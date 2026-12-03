import { afterEach, describe, expect, it, vi } from "vitest";
import type { OfflineStatus } from "../../../shared/contracts";
import { createOfflineService, type OfflineEnvironment } from "./createOfflineService";
import { missingResources, requiredResources } from "./resources";

const ORIGIN = "https://timeportal.test";

const loaded = [
  `${ORIGIN}/assets/index-abc.js`,
  `${ORIGIN}/assets/index-abc.css`,
  `${ORIGIN}/assets/unbounded-600.woff2?v=1`,
  `${ORIGIN}/registerSW.js`,
];

function env(over: Partial<OfflineEnvironment> & { cached?: string[] } = {}): Partial<OfflineEnvironment> {
  const cached = new Set(over.cached ?? ["/index.html", ...loaded.map((u) => new URL(u).pathname)]);
  return {
    serviceWorkerReady: async () => ({}),
    isCached: async (url) => cached.has(url),
    loadedResources: () => loaded,
    origin: ORIGIN,
    now: () => 42,
    ...over,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("requiredResources", () => {
  it("garde index.html et les ressources de même origine, sans query", () => {
    expect(
      requiredResources(
        [
          ...loaded,
          `${ORIGIN}/`,
          `${ORIGIN}/sw.js`,
          `${ORIGIN}/workbox-abeb32eb.js`,
          `${ORIGIN}/api/health?t=1`,
          "https://cdn.example.com/lib.js",
          "http://[invalid",
        ],
        ORIGIN,
      ),
    ).toEqual([
      "/assets/index-abc.css",
      "/assets/index-abc.js",
      "/assets/unbounded-600.woff2",
      "/index.html",
      "/registerSW.js",
    ]);
  });

  it("missingResources liste les absents et traite une erreur de cache comme absente", async () => {
    const missing = await missingResources(["/a", "/b", "/c"], async (u) => {
      if (u === "/c") throw new Error("boom");
      return u === "/a";
    });
    expect(missing).toEqual(["/b", "/c"]);
  });
});

describe("createOfflineService", () => {
  it("démarre en idle", () => {
    expect(createOfflineService({ env: env() }).getStatus()).toEqual({ state: "idle", cachedAt: null });
  });

  it("ready seulement si SW actif ET toutes les ressources en cache", async () => {
    const service = createOfflineService({ env: env() });
    const seen: OfflineStatus["state"][] = [];
    service.subscribe((s) => seen.push(s.state));

    expect(await service.prepare()).toEqual({ state: "ready", cachedAt: 42 });
    expect(seen).toEqual(["preparing", "ready"]);
  });

  it("une ressource manquante : error, avec son nom", async () => {
    const service = createOfflineService({
      env: env({ cached: ["/index.html", "/assets/index-abc.js", "/assets/index-abc.css", "/registerSW.js"] }),
    });
    const status = await service.prepare();
    expect(status.state).toBe("error");
    expect(status.cachedAt).toBeNull();
    expect(status.error).toContain("/assets/unbounded-600.woff2");
  });

  it("page de repli absente : error", async () => {
    const service = createOfflineService({
      env: env({ cached: loaded.map((u) => new URL(u).pathname) }),
    });
    expect((await service.prepare()).error).toContain("/index.html");
  });

  it("pas de Service Worker (navigateur ou http) : error", async () => {
    const status = await createOfflineService({ env: env({ serviceWorkerReady: null }) }).prepare();
    expect(status).toEqual({ state: "error", cachedAt: null, error: "service worker unsupported" });
  });

  it("pas de Cache Storage : error", async () => {
    const status = await createOfflineService({ env: env({ isCached: null }) }).prepare();
    expect(status.state).toBe("error");
  });

  it("SW jamais actif (npm run dev) : error après le timeout", async () => {
    vi.useFakeTimers();
    const service = createOfflineService({
      env: env({ serviceWorkerReady: () => new Promise(() => undefined) }),
      swReadyTimeoutMs: 1000,
    });
    const pending = service.prepare();
    expect(service.getStatus().state).toBe("preparing");
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending).error).toMatch(/no active service worker/);
  });

  it("partage une vérification en cours et permet de réessayer après une erreur", async () => {
    let cachedOk = false;
    const isCached = vi.fn(async () => cachedOk);
    const service = createOfflineService({ env: env({ isCached }) });

    const [a, b] = await Promise.all([service.prepare(), service.prepare()]);
    expect(a).toBe(b);
    expect(a.state).toBe("error");

    cachedOk = true;
    expect((await service.prepare()).state).toBe("ready");
  });
});
