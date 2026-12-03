// Tests de la fonction serveur POST /api/sync (dossier api/, testé ici car Vitest
// n'inclut que src/ et tests/).
import { describe, expect, it } from "vitest";
import { handleSync, MAX_ITEMS } from "../../../../api/_lib/syncCore";
import { createMemorySyncStore, createUpstashSyncStore, syncStoreFromEnv } from "../../../../api/_lib/syncStores";
import { POST } from "../../../../api/sync";

const item = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  kind: "score",
  payload: { score: 1 },
  createdAt: 1,
  ...over,
});
const post = (body: unknown) =>
  new Request("https://app.test/api/sync", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

describe("POST /api/sync", () => {
  it("confirme les nouveaux ids, signale les doublons, dit si le stockage est durable", async () => {
    const store = createMemorySyncStore();
    const first = await handleSync(post({ clientId: "c1", items: [item("a"), item("b")] }), store);
    expect(first.status).toBe(200);
    expect(first.headers.get("Cache-Control")).toContain("no-store");
    expect(await first.json()).toEqual({ acknowledged: ["a", "b"], duplicates: [], durable: false });

    const replay = await handleSync(post({ clientId: "c1", items: [item("b"), item("c")] }), store);
    expect(await replay.json()).toEqual({ acknowledged: ["c"], duplicates: ["b"], durable: false });
    expect(store.size()).toBe(3);
  });

  it("même id deux fois dans un lot : stocké une seule fois", async () => {
    const store = createMemorySyncStore();
    const res = await handleSync(post({ clientId: "c1", items: [item("a"), item("a")] }), store);
    expect(await res.json()).toMatchObject({ acknowledged: ["a"], duplicates: [] });
    expect(store.size()).toBe(1);
  });

  it.each([
    ["JSON invalide", "{", 400],
    ["clientId manquant", { items: [] }, 400],
    ["kind inconnu", { clientId: "c", items: [item("a", { kind: "hack" })] }, 400],
    ["id invalide", { clientId: "c", items: [item("../x")] }, 400],
    ["payload manquant", { clientId: "c", items: [item("a", { payload: undefined })] }, 400],
    ["trop d'éléments", { clientId: "c", items: Array.from({ length: MAX_ITEMS + 1 }, (_, i) => item(`i${i}`)) }, 400],
  ])("%s : %i et rien n'est stocké", async (_l, body, status) => {
    const store = createMemorySyncStore();
    expect((await handleSync(post(body), store)).status).toBe(status);
    expect(store.size()).toBe(0);
  });

  it("corps trop gros : 413", async () => {
    const big = { clientId: "c", items: [item("a", { payload: "x".repeat(600 * 1024) })] };
    expect((await handleSync(post(big), createMemorySyncStore())).status).toBe(413);
  });

  it("autre méthode que POST : 405", async () => {
    const res = await handleSync(new Request("https://app.test/api/sync"), createMemorySyncStore());
    expect(res.status).toBe(405);
  });

  it("stockage en panne : 503, rien n'est confirmé", async () => {
    const res = await handleSync(post({ clientId: "c", items: [item("a")] }), {
      durable: true,
      putIfAbsent: async () => {
        throw new Error("down");
      },
    });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "storage unavailable" });
  });

  it("la route exportée répond (stockage mémoire sans variables d'environnement)", async () => {
    const res = await POST(post({ clientId: "c", items: [item("route-1")] }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ acknowledged: ["route-1"], durable: false });
  });
});

describe("stockage Upstash (D-1, durable)", () => {
  it("utilise SET … NX en pipeline : OK = nouveau, null = doublon", async () => {
    const sent: unknown[] = [];
    const store = createUpstashSyncStore("https://redis.test/", "tok", async (url, init) => {
      expect(url).toBe("https://redis.test/pipeline");
      expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
      sent.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify([{ result: "OK" }, { result: null }]));
    });
    const res = await handleSync(post({ clientId: "c", items: [item("a"), item("b")] }), store);
    expect(await res.json()).toEqual({ acknowledged: ["a"], duplicates: ["b"], durable: true });
    expect((sent[0] as string[][])[0]?.slice(0, 2)).toEqual(["SET", "timeportal:sync:a"]);
    expect((sent[0] as string[][])[0]?.[3]).toBe("NX");
  });

  it("Upstash en erreur : 503 (jamais de faux succès)", async () => {
    const store = createUpstashSyncStore("https://redis.test", "tok", async () => new Response("x", { status: 500 }));
    expect((await handleSync(post({ clientId: "c", items: [item("a")] }), store)).status).toBe(503);
  });

  it("choisit Upstash seulement si URL et jeton sont présents", () => {
    expect(syncStoreFromEnv({}).durable).toBe(false);
    expect(syncStoreFromEnv({ KV_REST_API_URL: "https://r" }).durable).toBe(false);
    expect(syncStoreFromEnv({ KV_REST_API_URL: "https://r", KV_REST_API_TOKEN: "t" }).durable).toBe(true);
    expect(syncStoreFromEnv({ UPSTASH_REDIS_REST_URL: "https://r", UPSTASH_REDIS_REST_TOKEN: "t" }).durable).toBe(true);
  });
});
