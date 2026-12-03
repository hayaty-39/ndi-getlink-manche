import type { JourneyEventType, JourneyState } from "../../shared/contracts";

/** Durée indicative par défaut de la traversée (démo) : 5 minutes. */
export const DEFAULT_DURATION_MS = 5 * 60_000;

/** Fréquence de mise à jour de l'horloge (elapsedMs). */
export const DEFAULT_TICK_MS = 1_000;

/**
 * Séquence automatique des 5 événements officiels, dans l'ordre du défi.
 * `at` = fraction de la durée totale (0 → 1) à laquelle l'événement se déclenche.
 * `enters` = état dans lequel la traversée entre au moment de l'événement (facultatif).
 */
export interface TimelineStep {
  type: JourneyEventType;
  at: number;
  enters?: JourneyState;
}

export const JOURNEY_TIMELINE: readonly TimelineStep[] = [
  { type: "ROUGH_SEA", at: 0.15 },
  { type: "TUNNEL_ENTRY", at: 0.3, enters: "tunnel" },
  { type: "UK_CONTROL", at: 0.5 },
  { type: "FRANCE_RETURN", at: 0.7, enters: "returning" },
  { type: "FAMILY_BREAK", at: 0.85 },
];

/** Fin de la phase de préparation (preparing → boarding), en fraction de la durée. */
export const BOARDING_AT = 0.05;

/** Ordre des états : la traversée n'avance que vers l'avant. */
const STATE_ORDER: readonly JourneyState[] = [
  "idle",
  "preparing",
  "boarding",
  "tunnel",
  "returning",
  "completed",
];

export function stateRank(state: JourneyState): number {
  return STATE_ORDER.indexOf(state);
}

/** Renvoie l'état le plus avancé des deux. */
export function laterState(a: JourneyState, b: JourneyState): JourneyState {
  return stateRank(b) > stateRank(a) ? b : a;
}
