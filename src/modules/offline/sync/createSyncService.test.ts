import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConnectionState, NetworkService } from "../../../shared/contracts";
import { createEmitter } from "../../../shared/utils/emitter";
import { handleSync, type SyncStore } from "../../../../api/_lib/syncCore";
import { createMemorySyncStore } from "../../../../api/_lib/syncStores";
import { createMemoryBackend } from "../storage/backend";
import { createIdbStorage } from "../storage/createIdbStorage";
import { offlineMessages } from "../offline.messages";
import { createNetworkService } from "../network/createNetworkService";
import { createMemoryQueueBackend } from "./queueBackend";
import { createSyncService, OFFLINE_ERROR, type RealSyncService } from "./createSyncService";

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Le vrai cœur du serveur, appelé comme le ferait le navigateur. */
function serverFetch(store: SyncStore & { size(): number }) {
  const calls: { body: { clientId: string; items: { id: string }[] } }[] = [];
  const fetchImpl: Fetch = async (url, init) => {
    calls.push({ body: JSON.parse(String(init.body)) });
    return handleSync(new Request(`https://app.test${url}`, { method: init.method, body: init.body as string }), store);
  };
  return { fetchImpl, calls, store };
}

function fakeNetwork(initial: ConnectionState = "online") {
  let state = initial;
  const emitter = createEmitter<ConnectionState>();
  const network: Pick<NetworkService, "getState" | "probe" | "subscribe"> & { set(s: ConnectionState): void } = {
    getState: () => state,
    probe: vi.fn(async () => state),
    subscribe: emitter.subscribe,
    set(s) {
      state = s;
      emitter.emit(s);
    },
  };
  return network;
}

let services: RealSyncService[] = [];
function make(opts: Parameters<typeof createSyncService>[0]) {
  const s = createSyncService({ autoFlush: false, ...opts });
  services.push(s);
  return s;
}
afterEach(() => {
  services.forEach((s) => s.dispose());
  services = [];
  vi.useRealTimers();
});

const failing = (res: () => Promise<Response>): Fetch => () => res();

describe("createSyncService : envoi et accusés de réception", () => {
  it("envoie la file, ne retire que les ids confirmés, met lastSyncAt", async () => {
    const server = serverFetch(createMemorySyncStore());
    const sync = make({ backend: createMemoryQueueBackend(), fetch: server.fetchImpl, now: () => 99 });
    await sync.enqueue({ kind: "score", payload: { score: 1 } });
    await sync.enqueue({ kind: "score", payload: { score: 2 } });

    const result = await sync.flush();

    expect(result.ok).toBe(true);
    expect(result.sent).toBe(2);
    expect(result.acknowledged).toHaveLength(2);
    expect(await sync.getQueue()).toEqual([]);
    expect(sync.getStatus()).toEqual({ pending: 0, syncing: false, lastSyncAt: 99, lastError: null });
    expect(server.store.size()).toBe(2);
    expect(sync.isServerDurable()).toBe(false);
  });

  it("rejouer les mêmes éléments ne crée aucun doublon côté serveur", async () => {
    const server = serverFetch(createMemorySyncStore());
    const queue = createMemoryQueueBackend();
    const sync = make({ backend: queue, fetch: server.fetchImpl });
    await sync.enqueue({ kind: "score", payload: {} });
    const [item] = await sync.getQueue();

    await sync.flush();
    await queue.add(item!); // ex. réponse perdue : l'élément est encore dans la file
    const again = await sync.flush();

    expect(again.ok).toBe(true);
    expect(again.acknowledged).toEqual([item!.id]); // confirmé comme doublon, donc retiré
    expect(server.store.size()).toBe(1);
    expect(await sync.getQueue()).toEqual([]);
  });

  it.each([
    ["réseau coupé", failing(async () => Promise.reject(new TypeError("Failed to fetch"))), "Failed to fetch"],
    ["erreur 500", failing(async () => new Response("boom", { status: 500 })), "server responded 500"],
    ["erreur 400", failing(async () => new Response("bad", { status: 400 })), "server responded 400"],
    ["200 mais page HTML", failing(async () => new Response("<!doctype html>")), "invalid server response"],
    ["200 mais JSON inattendu", failing(async () => new Response(JSON.stringify({ ok: true }))), "invalid server response"],
  ])("%s : file conservée, erreur visible, aucun faux succès", async (_l, fetchImpl, error) => {
    const network = fakeNetwork();
    const sync = make({ backend: createMemoryQueueBackend(), fetch: fetchImpl, network });
    await sync.enqueue({ kind: "score", payload: {} });

    const result = await sync.flush();

    expect(result).toMatchObject({ ok: false, acknowledged: [], error });
    expect((await sync.getQueue()).length).toBe(1);
    expect(sync.getStatus()).toMatchObject({ pending: 1, syncing: false, lastSyncAt: null, lastError: error });
    expect(network.probe).toHaveBeenCalled();
  });

  it("ne retire que ce que le serveur confirme, même s'il en oublie", async () => {
    const queue = createMemoryQueueBackend();
    const sync = make({
      backend: queue,
      fetch: async (_u, init) => {
        const { items } = JSON.parse(String(init.body)) as { items: { id: string }[] };
        return new Response(JSON.stringify({ acknowledged: [items[0]!.id, "id-inconnu"], duplicates: [] }));
      },
    });
    await sync.enqueue({ kind: "score", payload: 1 });
    await sync.enqueue({ kind: "score", payload: 2 });

    const result = await sync.flush();

    expect(result.ok).toBe(false);
    expect(result.acknowledged).toHaveLength(1);
    expect((await sync.getQueue()).map((i) => i.payload)).toEqual([2]);
  });

  it("timeout : requête annulée, file conservée", async () => {
    vi.useFakeTimers();
    const sync = make({
      backend: createMemoryQueueBackend(),
      timeoutMs: 1000,
      fetch: (_u, init) =>
        new Promise<Response>((_r, reject) =>
          init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))),
        ),
    });
    await sync.enqueue({ kind: "score", payload: {} });
    const pending = sync.flush();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending).error).toBe("sync timeout");
    expect(sync.getStatus().pending).toBe(1);
  });

  it("hors ligne : n'essaie même pas, file conservée", async () => {
    const fetchImpl = vi.fn<Fetch>();
    const sync = make({ backend: createMemoryQueueBackend(), fetch: fetchImpl, network: fakeNetwork("offline") });
    await sync.enqueue({ kind: "score", payload: {} });
    expect(await sync.flush()).toEqual({ ok: false, sent: 0, acknowledged: [], error: OFFLINE_ERROR });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("envoie par lots et vide une longue file", async () => {
    const server = serverFetch(createMemorySyncStore());
    const sync = make({ backend: createMemoryQueueBackend(), fetch: server.fetchImpl, batchSize: 2 });
    for (let i = 0; i < 5; i++) await sync.enqueue({ kind: "score", payload: i });
    const result = await sync.flush();
    expect(result.ok).toBe(true);
    expect(server.calls.map((c) => c.body.items.length)).toEqual([2, 2, 1]);
    expect(server.store.size()).toBe(5);
  });

  it("partage un envoi en cours au lieu d'en lancer deux", async () => {
    const server = serverFetch(createMemorySyncStore());
    const sync = make({ backend: createMemoryQueueBackend(), fetch: server.fetchImpl });
    await sync.enqueue({ kind: "score", payload: {} });
    const [a, b] = await Promise.all([sync.flush(), sync.flush()]);
    expect(a).toBe(b);
    expect(server.calls).toHaveLength(1);
  });
});

describe("createSyncService : file et progression", () => {
  it("un nouvel instantané de progression remplace les précédents ; les scores restent", async () => {
    const sync = make({ backend: createMemoryQueueBackend() });
    await sync.enqueue({ kind: "progress", payload: { v: 1 } });
    await sync.enqueue({ kind: "score", payload: { s: 1 } });
    await sync.enqueue({ kind: "progress", payload: { v: 2 } });
    expect((await sync.getQueue()).map((i) => [i.kind, i.payload])).toEqual([
      ["score", { s: 1 }],
      ["progress", { v: 2 }],
    ]);
  });

  it("relit la file au démarrage (rechargement)", async () => {
    const queue = createMemoryQueueBackend();
    const first = make({ backend: queue });
    await first.enqueue({ kind: "score", payload: {} });
    const reloaded = make({ backend: queue });
    await reloaded.ready;
    expect(reloaded.getStatus().pending).toBe(1);
  });

  it("de bout en bout : storage -> file -> serveur", async () => {
    const server = serverFetch(createMemorySyncStore());
    const sync = make({ backend: createMemoryQueueBackend(), fetch: server.fetchImpl });
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });
    await storage.updateProgress({ solvedRiddles: ["r1"] });
    await storage.updateProgress({ solvedRiddles: ["r1", "r2"] });
    expect((await sync.flush()).ok).toBe(true);
    expect(server.calls[0]?.body.items).toHaveLength(1); // seul le dernier instantané part
  });
});

describe("createSyncService : envois automatiques", () => {
  it("au retour du réseau, la file part toute seule", async () => {
    vi.useFakeTimers();
    const server = serverFetch(createMemorySyncStore());
    const network = fakeNetwork("offline");
    const sync = make({ backend: createMemoryQueueBackend(), fetch: server.fetchImpl, network, autoFlush: true });
    await sync.enqueue({ kind: "score", payload: {} });
    await vi.advanceTimersByTimeAsync(5000);
    expect(server.calls).toHaveLength(0);

    network.set("online");
    await vi.advanceTimersByTimeAsync(10);
    await vi.waitFor(() => expect(sync.getStatus().pending).toBe(0));
    expect(server.calls).toHaveLength(1);
  });

  it("après un échec : nouvel essai avec un délai croissant (backoff)", async () => {
    vi.useFakeTimers();
    let up = false;
    const server = serverFetch(createMemorySyncStore());
    const times: number[] = [];
    const sync = make({
      backend: createMemoryQueueBackend(),
      autoFlush: true,
      backoffBaseMs: 1000,
      debounceMs: 0,
      fetch: async (u, i) => {
        times.push(Date.now());
        return up ? server.fetchImpl(u, i) : Promise.reject(new TypeError("Failed to fetch"));
      },
    });
    const t0 = Date.now();
    await sync.enqueue({ kind: "score", payload: {} });
    await vi.advanceTimersByTimeAsync(0); // 1er essai
    await vi.advanceTimersByTimeAsync(1000); // 2e : +1 s
    await vi.advanceTimersByTimeAsync(2000); // 3e : +2 s
    up = true;
    await vi.advanceTimersByTimeAsync(4000); // 4e : +4 s, réussit
    expect(times.map((t) => t - t0)).toEqual([0, 1000, 3000, 7000]);
    expect(sync.getStatus()).toMatchObject({ pending: 0, lastError: null });
  });
});

describe("offlineMessages", () => {
  it("FR et EN ont les mêmes clés, toutes non vides", () => {
    expect(Object.keys(offlineMessages.fr).sort()).toEqual(Object.keys(offlineMessages.en).sort());
    for (const lang of ["fr", "en"] as const) {
      for (const v of Object.values(offlineMessages[lang])) expect(v.trim()).not.toBe("");
    }
  });
});

describe("createSyncService : réseau simulé et dégradé (ME-9)", () => {
  it("hors ligne simulé : la file attend comme en vrai ; fin de simulation : elle part", async () => {
    vi.useFakeTimers();
    const server = serverFetch(createMemorySyncStore());
    const network = createNetworkService({
      probeOnStart: false,
      intervalMs: 0,
      env: {
        isOnline: () => true,
        isHidden: () => false,
        connectionEvents: null,
        visibilityEvents: null,
        now: () => 0,
        fetch: async () => new Response(JSON.stringify({ ok: true, service: "timeportal", time: 1 })),
      },
    });
    network.simulate("offline");
    const sync = make({ backend: createMemoryQueueBackend(), fetch: server.fetchImpl, network, autoFlush: true, debounceMs: 0 });
    await sync.enqueue({ kind: "score", payload: {} });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(server.calls).toHaveLength(0);
    const manual = await sync.flush();
    expect(manual.ok).toBe(false);
    expect(manual.error).toBe(OFFLINE_ERROR);
    expect(sync.getStatus().pending).toBe(1);

    network.simulate(null);
    await vi.advanceTimersByTimeAsync(10);
    await vi.waitFor(() => expect(sync.getStatus().pending).toBe(0));
    expect(server.calls).toHaveLength(1);
    network.dispose();
  });

  it("dégradé : l'envoi automatique est reporté, flush() part tout de suite", async () => {
    vi.useFakeTimers();
    const server = serverFetch(createMemorySyncStore());
    const network = fakeNetwork("degraded");
    const sync = make({
      backend: createMemoryQueueBackend(),
      fetch: server.fetchImpl,
      network,
      autoFlush: true,
      debounceMs: 1_000,
      degradedDelayMs: 15_000,
    });
    await sync.enqueue({ kind: "score", payload: {} });
    await vi.advanceTimersByTimeAsync(14_000);
    expect(server.calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1_100);
    await vi.waitFor(() => expect(sync.getStatus().pending).toBe(0));
    expect(server.calls).toHaveLength(1);

    await sync.enqueue({ kind: "score", payload: {} });
    const res = await sync.flush();
    expect(res.ok).toBe(true);
    expect(server.calls).toHaveLength(2);
  });
});
