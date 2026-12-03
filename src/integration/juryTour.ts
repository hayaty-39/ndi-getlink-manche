import type { JourneyEventType, SimulatedState } from "../shared/contracts";
import type { Route } from "../app/router";

/**
 * Mode jury (HA-14) : la visite guidée de 3 minutes, sous forme de DONNÉES.
 * Chaque étape dit où aller et quoi déclencher ; le contrôleur (juryTourController.ts) l'exécute.
 * Les textes sont dans common.messages.ts : app.tour.<id>.title / app.tour.<id>.say.
 */
export type TourAction =
  | { kind: "go"; to: Route }
  /** Démarre une traversée neuve (les événements suivants sont déclenchés à la main, avant l'horaire automatique). */
  | { kind: "journeyStart" }
  | { kind: "event"; type: JourneyEventType }
  /** Simulation de réseau : toujours affichée « Simulation » ; null = retour au réseau réel. */
  | { kind: "network"; state: SimulatedState | null };

export interface TourStep {
  id: string;
  /** Durée de l'étape en lecture automatique. */
  ms: number;
  actions: readonly TourAction[];
}

export const TOUR_STEPS: readonly TourStep[] = [
  { id: "home", ms: 14_000, actions: [{ kind: "go", to: { name: "home" } }] },
  { id: "room", ms: 14_000, actions: [{ kind: "go", to: { name: "room", id: "inventions" } }] },
  {
    id: "relic",
    ms: 16_000,
    actions: [{ kind: "go", to: { name: "room", id: "inventions", objectId: "crispr-2012" } }],
  },
  { id: "timeline", ms: 16_000, actions: [{ kind: "go", to: { name: "timeline", year: 2046 } }] },
  { id: "journey", ms: 10_000, actions: [{ kind: "go", to: { name: "journey" } }, { kind: "journeyStart" }] },
  { id: "roughSea", ms: 12_000, actions: [{ kind: "event", type: "ROUGH_SEA" }] },
  { id: "tunnel", ms: 12_000, actions: [{ kind: "event", type: "TUNNEL_ENTRY" }] },
  { id: "ukControl", ms: 12_000, actions: [{ kind: "event", type: "UK_CONTROL" }] },
  { id: "franceReturn", ms: 12_000, actions: [{ kind: "event", type: "FRANCE_RETURN" }] },
  { id: "familyBreak", ms: 10_000, actions: [{ kind: "event", type: "FAMILY_BREAK" }] },
  { id: "game", ms: 18_000, actions: [{ kind: "go", to: { name: "torch" } }] },
  {
    id: "offline",
    ms: 20_000,
    actions: [{ kind: "go", to: { name: "passport" } }, { kind: "network", state: "offline" }],
  },
  { id: "back", ms: 14_000, actions: [{ kind: "network", state: null }] },
];

/** Durée totale de la visite (ms). */
export function tourTotalMs(steps: readonly TourStep[]): number {
  return steps.reduce((sum, s) => sum + s.ms, 0);
}

/** Index valide le plus proche (Précédent / Suivant ne sortent jamais de la visite). */
export function clampStep(steps: readonly TourStep[], index: number): number {
  return Math.min(Math.max(Math.round(index), 0), Math.max(steps.length - 1, 0));
}

/** Temps écoulé dans la visite au DÉBUT de l'étape `index` (pour afficher « 1:12 / 3:00 »). */
export function startOfStep(steps: readonly TourStep[], index: number): number {
  return tourTotalMs(steps.slice(0, clampStep(steps, index)));
}

/** « 3:00 » */
export function formatTourClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
