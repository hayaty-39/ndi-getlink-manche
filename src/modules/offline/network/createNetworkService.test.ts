import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConnectionState } from "../../../shared/contracts";
import { GET as healthHandler } from "../../../../api/health";
import { classifyProbe, isHealthBody } from "./classify";
import { createNetworkService, type RealNetworkService } from "./createNetworkService";

const okBody = () => new Response(JSON.stringify({ ok: true, service: "timeportal", time: 1 }));

function setup(opts: {
  online?: boolean;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  elapsedMs?: number;
}) {
  let online = opts.online ?? true;
  const connectionEvents = new EventTarget();
  const visibilityEvents = new EventTarget();
  const calls: { url: string; init: RequestInit }[] = [];
  let clock = 0;
  const fetchImpl = opts.fetch ?? (async () => okBody());
  const service = createNetworkService({
    probeOnStart: false,
    intervalMs: 0,
    env: {
      isOnline: () => online,
      isHidden: () => false,
      connectionEvents,
      visibilityEvents,
      now: () => clock,
      fetch: async (url, init) => {
        calls.push({ url, init });
        const res = await fetchImpl(url, init);
        clock += opts.elapsedMs ?? 100;
        return res;
      },
    },
  });
  const seen: ConnectionState[] = [];
  service.subscribe((s) => seen.push(s));
  return {
    service,
    calls,
    seen,
    connectionEvents,
    setOnline(v: boolean) {
      online = v;
    },
  };
}

let current: RealNetworkService | null = null;
afterEach(() => {
  current?.dispose();
  current = null;
  vi.useRealTimers();
});

describe("classify", () => {
  it("offline si injoignable, degraded au-delà de 2,5 s, sinon online", () => {
    expect(classifyProbe({ reachable: false })).toBe("offline");
    expect(classifyProbe({ reachable: false, timedOut: true, browserOnline: true })).toBe("degraded");
    expect(classifyProbe({ reachable: false, timedOut: true, browserOnline: false })).toBe("offline");
    expect(classifyProbe({ reachable: false, timedOut: false, browserOnline: true })).toBe("offline");
    expect(classifyProbe({ reachable: true, elapsedMs: 1500 })).toBe("online");
    expect(classifyProbe({ reachable: true, elapsedMs: 2500 })).toBe("online");
    expect(classifyProbe({ reachable: true, elapsedMs: 2501 })).toBe("degraded");
  });

  it("n'accepte que le corps de notre endpoint", () => {
    expect(isHealthBody({ ok: true, service: "timeportal" })).toBe(true);
    expect(isHealthBody({ ok: true })).toBe(false);
    expect(isHealthBody("<!doctype html>")).toBe(false);
  });
});

describe("api/health", () => {
  it("répond 200, JSON valide et jamais mis en cache", async () => {
    const res = healthHandler();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(isHealthBody(await res.json())).toBe(true);
  });
});

describe("createNetworkService", () => {
  it("navigator.onLine === false : offline sans aucun appel réseau", async () => {
    const t = setup({ online: false });
    current = t.service;
    expect(t.service.getState()).toBe("offline");
    expect(await t.service.probe()).toBe("offline");
    expect(t.calls).toHaveLength(0);
  });

  it("sonde GET /api/health?t=… en no-store, même origine", async () => {
    const t = setup({});
    current = t.service;
    expect(await t.service.probe()).toBe("online");
    expect(t.calls).toHaveLength(1);
    expect(t.calls[0]?.url).toMatch(/^\/api\/health\?t=\d+$/);
    expect(t.calls[0]?.init.cache).toBe("no-store");
    expect(t.calls[0]?.init.method).toBe("GET");
  });

  it("réponse en ~1 s (latence Vercel normale) : online", async () => {
    const t = setup({ elapsedMs: 1100 });
    current = t.service;
    expect(await t.service.probe()).toBe("online");
  });

  it("réponse lente (> 2,5 s) : degraded", async () => {
    const t = setup({ elapsedMs: 2600 });
    current = t.service;
    expect(await t.service.probe()).toBe("degraded");
    expect(t.seen).toEqual(["degraded"]);
  });

  it.each([
    ["erreur réseau", async () => Promise.reject(new TypeError("Failed to fetch"))],
    ["statut 503", async () => new Response("down", { status: 503 })],
    ["page HTML de repli en 200", async () => new Response("<!doctype html><html></html>")],
    ["JSON d'un autre service", async () => new Response(JSON.stringify({ ok: true }))],
  ])("%s : offline", async (_label, fetchImpl) => {
    const t = setup({ fetch: fetchImpl });
    current = t.service;
    expect(await t.service.probe()).toBe("offline");
    expect(t.seen).toEqual(["offline"]);
  });

  it("timeout de 3 s avec navigator.onLine vrai : requête annulée, état degraded (réseau lent)", async () => {
    vi.useFakeTimers();
    let aborted = false;
    const t = setup({
      fetch: (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => {
            aborted = true;
            reject(new DOMException("aborted", "AbortError"));
          });
        }),
    });
    current = t.service;
    const pending = t.service.probe();
    await vi.advanceTimersByTimeAsync(3000);
    expect(await pending).toBe("degraded");
    expect(aborted).toBe(true);
    expect(t.seen).toEqual(["degraded"]);
  });

  it("timeout de 3 s si navigator.onLine passe à faux pendant la sonde : offline", async () => {
    vi.useFakeTimers();
    const t = setup({
      fetch: (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        }),
    });
    current = t.service;
    const pending = t.service.probe();
    t.setOnline(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await pending).toBe("offline");
  });

  it("erreur réseau immédiate (pas un timeout) : offline même si navigator.onLine est vrai", async () => {
    const t = setup({ fetch: async () => Promise.reject(new TypeError("Failed to fetch")) });
    current = t.service;
    expect(await t.service.probe()).toBe("offline");
  });

  it("partage une sonde en cours au lieu d'en lancer plusieurs", async () => {
    const t = setup({});
    current = t.service;
    await Promise.all([t.service.probe(), t.service.probe(), t.service.probe()]);
    expect(t.calls).toHaveLength(1);
  });

  it("n'émet que lors d'un changement d'état", async () => {
    const t = setup({});
    current = t.service;
    await t.service.probe();
    await t.service.probe();
    expect(t.seen).toEqual([]); // était déjà "online"
  });

  it("événement offline : passe offline tout de suite et ignore une sonde déjà partie", async () => {
    let release: (r: Response) => void = () => undefined;
    const t = setup({ fetch: () => new Promise<Response>((r) => (release = r)) });
    current = t.service;
    const pending = t.service.probe();
    t.setOnline(false);
    t.connectionEvents.dispatchEvent(new Event("offline"));
    expect(t.service.getState()).toBe("offline");
    release(okBody());
    await pending;
    expect(t.service.getState()).toBe("offline");
  });

  it("événement online : vérifie par une sonde avant de repasser online", async () => {
    let healthy = false;
    const t = setup({
      online: false,
      fetch: async () => (healthy ? okBody() : Promise.reject(new TypeError("Failed to fetch"))),
    });
    current = t.service;

    t.setOnline(true);
    t.connectionEvents.dispatchEvent(new Event("online"));
    expect(t.calls).toHaveLength(1); // la sonde est partie dès l'événement
    await t.service.probe(); // attend cette même sonde (partagée)
    expect(t.calls).toHaveLength(1);
    expect(t.service.getState()).toBe("offline"); // Wi-Fi revenu mais serveur injoignable

    healthy = true;
    expect(await t.service.probe()).toBe("online");
    expect(t.seen).toEqual(["online"]);
  });

  it("dispose() retire les écouteurs", () => {
    const t = setup({});
    t.service.dispose();
    t.connectionEvents.dispatchEvent(new Event("offline"));
    expect(t.service.getState()).toBe("online");
  });
});
