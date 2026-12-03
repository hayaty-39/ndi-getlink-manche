import type { Listener, Unsubscribe } from "./common";

export type ConnectionState = "online" | "offline" | "degraded";

export interface NetworkService {
  getState(): ConnectionState;
  probe(): Promise<ConnectionState>;   // vérifie réellement (voir §6)
  subscribe(l: Listener<ConnectionState>): Unsubscribe;
}

/** État qu'on peut simuler pour la démo (v2, HA-11). */
export type SimulatedState = Exclude<ConnectionState, "online">;

/**
 * Simulation de réseau pour la démo (v2, HA-11 ; implémentation réelle ME-9).
 * Une simulation est TOUJOURS affichée comme telle à l'écran (« Simulation »).
 */
export interface NetworkSimulation {
  /** Force un état ("offline" | "degraded") ; null = retour à l'état réel. Prévient les abonnés. */
  simulate(state: SimulatedState | null): void;
  isSimulated(): boolean;
}
