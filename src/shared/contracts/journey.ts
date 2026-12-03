import type { Listener, Unsubscribe } from "./common";

export type JourneyState =
  | "idle" | "preparing" | "boarding" | "tunnel" | "returning" | "completed";

export type JourneyEventType =
  | "ROUGH_SEA" | "TUNNEL_ENTRY" | "UK_CONTROL" | "FRANCE_RETURN" | "FAMILY_BREAK";

export interface JourneyEvent {
  type: JourneyEventType;
  source: "auto" | "manual";
  at: number; // Date.now()
}

export interface JourneySnapshot {
  state: JourneyState;
  elapsedMs: number;
  durationMs: number;   // durée indicative de la traversée
  stepIndex: number;
  stepCount: number;
  lastEvent: JourneyEvent | null;
}

export interface JourneyController {
  getSnapshot(): JourneySnapshot;
  start(): void;
  stop(): void;
  reset(): void;
  trigger(type: JourneyEventType): void;               // manuel : panneau démo
  subscribe(l: Listener<JourneySnapshot>): Unsubscribe;
  onEvent(l: Listener<JourneyEvent>): Unsubscribe;
}
