/**
 * OfflineService réel (ME-3), ARCHITECTURE §6.1 :
 * prepare() ne renvoie "ready" qu'après une vérification RÉELLE :
 *   1. un Service Worker est actif pour cette page (navigator.serviceWorker.ready, timeout) ;
 *   2. la page de repli (index.html) est dans Cache Storage ;
 *   3. chaque ressource de même origine chargée par la page (JS, CSS, polices, images)
 *      est dans Cache Storage.
 * Sinon : "error", avec la raison et la liste des ressources manquantes.
 *
 * Le précache lui-même est fait par Workbox (vite-plugin-pwa) à l'installation du SW ;
 * ce service vérifie le résultat, il ne télécharge rien.
 * Les messages d'erreur sont techniques (anglais) : l'interface affiche son propre texte traduit.
 */
import type { OfflineService, OfflineStatus } from "../../../shared/contracts";
import { createEmitter } from "../../../shared/utils/emitter";
import { missingResources, requiredResources } from "./resources";

export const SW_READY_TIMEOUT_MS = 20_000;

export interface OfflineEnvironment {
  /** Résout quand un SW est actif ; null si les Service Workers ne sont pas disponibles. */
  serviceWorkerReady: (() => Promise<unknown>) | null;
  /** caches.match(url, { ignoreSearch: true }) ; null si Cache Storage indisponible. */
  isCached: ((url: string) => Promise<boolean>) | null;
  /** URLs des ressources chargées par la page (performance + DOM). */
  loadedResources: () => string[];
  origin: string;
  now: () => number;
}

export interface OfflineServiceOptions {
  env?: Partial<OfflineEnvironment>;
  swReadyTimeoutMs?: number;
}

function browserEnvironment(): OfflineEnvironment {
  const hasWindow = typeof window !== "undefined";
  const sw =
    typeof navigator !== "undefined" && "serviceWorker" in navigator ? navigator.serviceWorker : null;
  const cacheStorage = hasWindow && "caches" in window ? window.caches : null;
  return {
    serviceWorkerReady: sw ? () => sw.ready : null,
    isCached: cacheStorage
      ? async (url) => (await cacheStorage.match(url, { ignoreSearch: true })) !== undefined
      : null,
    loadedResources: () => {
      if (!hasWindow) return [];
      const fromPerf = performance
        .getEntriesByType("resource")
        .map((e) => e.name);
      const fromDom = [
        ...Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]"), (s) => s.src),
        ...Array.from(
          document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href], link[rel="manifest"][href]'),
          (l) => l.href,
        ),
      ];
      return [...fromPerf, ...fromDom];
    },
    origin: hasWindow ? window.location.origin : "http://localhost",
    now: () => Date.now(),
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export function createOfflineService(options: OfflineServiceOptions = {}): OfflineService {
  const env: OfflineEnvironment = { ...browserEnvironment(), ...options.env };
  const swTimeout = options.swReadyTimeoutMs ?? SW_READY_TIMEOUT_MS;
  const emitter = createEmitter<OfflineStatus>();
  let status: OfflineStatus = { state: "idle", cachedAt: null };
  let running: Promise<OfflineStatus> | null = null;

  const set = (next: OfflineStatus): OfflineStatus => {
    status = next;
    emitter.emit(status);
    return status;
  };
  const fail = (error: string) => set({ state: "error", cachedAt: null, error });

  async function verify(): Promise<OfflineStatus> {
    set({ state: "preparing", cachedAt: status.cachedAt });
    const { serviceWorkerReady, isCached } = env;
    if (!serviceWorkerReady) return fail("service worker unsupported");
    if (!isCached) return fail("cache storage unsupported");
    try {
      await withTimeout(serviceWorkerReady(), swTimeout, "no active service worker (dev mode?)");
      const required = requiredResources(env.loadedResources(), env.origin);
      const missing = await missingResources(required, isCached);
      if (missing.length > 0) {
        return fail(`not cached (${missing.length}/${required.length}): ${missing.slice(0, 5).join(", ")}`);
      }
      return set({ state: "ready", cachedAt: env.now() });
    } catch (err) {
      return fail(err instanceof Error ? err.message : String(err));
    }
  }

  return {
    getStatus: () => status,
    prepare() {
      running ??= verify().finally(() => {
        running = null;
      });
      return running;
    },
    subscribe: emitter.subscribe,
  };
}
