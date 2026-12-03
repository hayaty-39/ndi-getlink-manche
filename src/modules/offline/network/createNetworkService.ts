/**
 * NetworkService réel (ME-2), selon ARCHITECTURE §6.3 :
 * - navigator.onLine === false  -> "offline" sans appel réseau ;
 * - sinon probe() : GET /api/health?t=<now>, cache "no-store", timeout 3 s.
 *   Échec (réseau, statut ≠ 2xx, corps invalide) -> "offline" ;
 *   timeout alors que navigator.onLine est vrai -> "degraded" (réseau lent : la sync est tentée) ;
 *   réponse valide en plus de 2,5 s -> "degraded" ; sinon "online".
 * - Écoute des événements online/offline, sonde au démarrage, toutes les 30 s (60 s en mode dégradé,
 *   réel ou simulé ; sauté quand l'onglet est caché) et au retour sur l'onglet.
 * - Simulation de démo (ME-9, contrat NetworkSimulation) : simulate("offline" | "degraded") impose l'état
 *   vu par TOUS les abonnés (écran ET file de sync) ; probe() renvoie alors l'état simulé sans requête.
 *   L'état réel continue d'être suivi en silence ; simulate(null) le rend et relance une vraie sonde.
 *   L'écran affiche toujours « Simulation » quand isSimulated() est vrai (src/app).
 *
 * Seul appel réseau autorisé avec POST /api/sync (CLAUDE.md §6) : même origine uniquement.
 */
import type { ConnectionState, NetworkService, NetworkSimulation, SimulatedState } from "../../../shared/contracts";
import { createEmitter } from "../../../shared/utils/emitter";
import {
  classifyProbe,
  DEGRADED_AFTER_MS,
  DEGRADED_PROBE_INTERVAL_MS,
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
  /** Intervalle des sondes en mode dégradé (par défaut 60 s). */
  degradedIntervalMs?: number;
  /** Sonde immédiate à la création (par défaut true). */
  probeOnStart?: boolean;
}

export interface RealNetworkService extends NetworkService, NetworkSimulation {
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
  const degradedIntervalMs = options.degradedIntervalMs ?? DEGRADED_PROBE_INTERVAL_MS;

  const emitter = createEmitter<ConnectionState>();
  // Avant la première sonde, on ne sait que ce que dit le navigateur.
  // "online" est provisoire : la sonde lancée au démarrage le confirme ou le corrige (≤ 3 s).
  let state: ConnectionState = env.isOnline() ? "online" : "offline";
  // Simulation de démo : quand elle est active, c'est l'état vu par tout le monde.
  let simulated: SimulatedState | null = null;
  const current = (): ConnectionState => simulated ?? state;
  let inFlight: Promise<ConnectionState> | null = null;
  let inFlightGeneration = -1;
  // Incrémenté par l'événement "offline" : une sonde lancée avant est ignorée.
  let generation = 0;

  /** Met à jour l'état RÉEL ; les abonnés ne sont prévenus que hors simulation. */
  const setState = (next: ConnectionState) => {
    if (next === state) return;
    state = next;
    if (simulated === null) emitter.emit(state);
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

  /** Sonde réelle (met à jour l'état réel) ; renvoie l'état vu par l'application. */
  function probeReal(): Promise<ConnectionState> {
    // Une sonde en cours est partagée, sauf si un événement "offline" l'a rendue obsolète.
    if (inFlight && inFlightGeneration === generation) return inFlight;
    const gen = generation;
    inFlightGeneration = gen;
    inFlight = runProbe()
      .then((result) => {
        if (gen === generation) setState(result);
        return current();
      })
      .finally(() => {
        if (inFlightGeneration === gen) inFlight = null;
      });
    return inFlight;
  }

  /** En simulation, aucune requête : l'application reçoit l'état simulé. */
  function probe(): Promise<ConnectionState> {
    if (simulated !== null) return Promise.resolve(simulated);
    return probeReal();
  }

  const onOnline = () => {
    void probeReal();
  };
  const onOffline = () => {
    generation += 1;
    setState("offline");
  };
  const onVisibility = () => {
    if (!env.isHidden()) void probeReal();
  };

  env.connectionEvents?.addEventListener("online", onOnline);
  env.connectionEvents?.addEventListener("offline", onOffline);
  env.visibilityEvents?.addEventListener("visibilitychange", onVisibility);
  // Sonde périodique : le délai suivant dépend de l'état vu (dégradé = sondes espacées).
  let periodic: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  const scheduleProbe = () => {
    if (intervalMs <= 0 || disposed) return;
    const delay = current() === "degraded" ? Math.max(intervalMs, degradedIntervalMs) : intervalMs;
    periodic = setTimeout(() => {
      periodic = null;
      if (!env.isHidden()) void probeReal();
      scheduleProbe();
    }, delay);
  };
  scheduleProbe();
  if (options.probeOnStart ?? true) void probeReal();

  return {
    getState: current,
    probe,
    subscribe: emitter.subscribe,
    simulate(next) {
      if (next === simulated) return;
      simulated = next;
      emitter.emit(current());
      // Le rythme des sondes suit le nouvel état.
      if (periodic !== null) clearTimeout(periodic);
      scheduleProbe();
      // Retour au réel : on vérifie tout de suite plutôt que de rendre un état peut-être ancien.
      if (next === null) void probeReal();
    },
    isSimulated: () => simulated !== null,
    dispose() {
      disposed = true;
      env.connectionEvents?.removeEventListener("online", onOnline);
      env.connectionEvents?.removeEventListener("offline", onOffline);
      env.visibilityEvents?.removeEventListener("visibilitychange", onVisibility);
      if (periodic !== null) clearTimeout(periodic);
    },
  };
}
