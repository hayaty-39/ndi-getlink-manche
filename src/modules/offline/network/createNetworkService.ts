/**
 * NetworkService réel (ME-2), selon ARCHITECTURE §6.3 :
 * - navigator.onLine === false  -> "offline" sans appel réseau ;
 * - sinon probe() : GET /api/health?t=<now>, cache "no-store", timeout 3 s.
 *   Échec (réseau, statut ≠ 2xx, corps invalide) -> "offline" ;
 *   timeout alors que navigator.onLine est vrai -> "degraded" (réseau lent : la sync est tentée) ;
 *   réponse valide en plus de 1,5 s -> "degraded" ; sinon "online".
 * - Écoute des événements online/offline, sonde au démarrage, toutes les 30 s
 *   (sauté quand l'onglet est caché) et au retour sur l'onglet.
 *
 * Seul appel réseau autorisé avec POST /api/sync (CLAUDE.md §6) : même origine uniquement.
 */
import type { ConnectionState, NetworkService } from "../../../shared/contracts";
import { createEmitter } from "../../../shared/utils/emitter";
import {
  classifyProbe,
  DEGRADED_AFTER_MS,
  HEALTH_PATH,
  isHealthBody,
  PROBE_INTERVAL_MS,
  PROBE_TIMEOUT_MS,
} from "./classify";

/** Ce dont le service a besoin de l'environnement (injectable pour les tests). */
export interface NetworkEnvironment {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  isOnline: () => boolean;
  isHidden: () => boolean;
  /** Reçoit "online" / "offline" (window). */
  connectionEvents: EventTarget | null;
  /** Reçoit "visibilitychange" (document). */
  visibilityEvents: EventTarget | null;
  now: () => number;
}

export interface NetworkServiceOptions {
  env?: Partial<NetworkEnvironment>;
  healthPath?: string;
  timeoutMs?: number;
  degradedAfterMs?: number;
  /** 0 désactive la sonde périodique. */
  intervalMs?: number;
  /** Sonde immédiate à la création (par défaut true). */
  probeOnStart?: boolean;
}

export interface RealNetworkService extends NetworkService {
  /** Retire les écouteurs et la minuterie (tests, rechargement à chaud). */
  dispose(): void;
}

function browserEnvironment(): NetworkEnvironment {
  const hasWindow = typeof window !== "undefined";
  const hasDocument = typeof document !== "undefined";
  return {
    fetch: (url, init) => fetch(url, init),
    isOnline: () => (typeof navigator === "undefined" ? true : navigator.onLine),
    isHidden: () => hasDocument && document.visibilityState === "hidden",
    connectionEvents: hasWindow ? window : null,
    visibilityEvents: hasDocument ? document : null,
    now: () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
  };
}

export function createNetworkService(options: NetworkServiceOptions = {}): RealNetworkService {
  const env: NetworkEnvironment = { ...browserEnvironment(), ...options.env };
  const healthPath = options.healthPath ?? HEALTH_PATH;
  const timeoutMs = options.timeoutMs ?? PROBE_TIMEOUT_MS;
  const degradedAfterMs = options.degradedAfterMs ?? DEGRADED_AFTER_MS;
  const intervalMs = options.intervalMs ?? PROBE_INTERVAL_MS;

  const emitter = createEmitter<ConnectionState>();
  // Avant la première sonde, on ne sait que ce que dit le navigateur.
  // "online" est provisoire : la sonde lancée au démarrage le confirme ou le corrige (≤ 3 s).
  let state: ConnectionState = env.isOnline() ? "online" : "offline";
  let inFlight: Promise<ConnectionState> | null = null;
  let inFlightGeneration = -1;
  // Incrémenté par l'événement "offline" : une sonde lancée avant est ignorée.
  let generation = 0;

  const setState = (next: ConnectionState) => {
    if (next === state) return;
    state = next;
    emitter.emit(state);
  };

  async function runProbe(): Promise<ConnectionState> {
    if (!env.isOnline()) return "offline";
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const started = env.now();
    try {
      const sep = healthPath.includes("?") ? "&" : "?";
      const res = await env.fetch(`${healthPath}${sep}t=${Date.now()}`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!res.ok) return "offline";
      const body: unknown = await res.json();
      if (!isHealthBody(body)) return "offline";
      return classifyProbe({ reachable: true, elapsedMs: env.now() - started }, degradedAfterMs);
    } catch {
      // Réseau coupé, DNS, JSON invalide : serveur injoignable ("offline").
      // Timeout avec navigator.onLine vrai : réseau lent ("degraded"), voir classifyProbe.
      return classifyProbe({ reachable: false, timedOut, browserOnline: env.isOnline() }, degradedAfterMs);
    } finally {
      clearTimeout(timer);
    }
  }

  function probe(): Promise<ConnectionState> {
    // Une sonde en cours est partagée, sauf si un événement "offline" l'a rendue obsolète.
    if (inFlight && inFlightGeneration === generation) return inFlight;
    const gen = generation;
    inFlightGeneration = gen;
    inFlight = runProbe()
      .then((result) => {
        if (gen === generation) setState(result);
        return state;
      })
      .finally(() => {
        if (inFlightGeneration === gen) inFlight = null;
      });
    return inFlight;
  }

  const onOnline = () => {
    void probe();
  };
  const onOffline = () => {
    generation += 1;
    setState("offline");
  };
  const onVisibility = () => {
    if (!env.isHidden()) void probe();
  };

  env.connectionEvents?.addEventListener("online", onOnline);
  env.connectionEvents?.addEventListener("offline", onOffline);
  env.visibilityEvents?.addEventListener("visibilitychange", onVisibility);
  const interval =
    intervalMs > 0
      ? setInterval(() => {
          if (!env.isHidden()) void probe();
        }, intervalMs)
      : null;
  if (options.probeOnStart ?? true) void probe();

  return {
    getState: () => state,
    probe,
    subscribe: emitter.subscribe,
    dispose() {
      env.connectionEvents?.removeEventListener("online", onOnline);
      env.connectionEvents?.removeEventListener("offline", onOffline);
      env.visibilityEvents?.removeEventListener("visibilitychange", onVisibility);
      if (interval !== null) clearInterval(interval);
    },
  };
}
