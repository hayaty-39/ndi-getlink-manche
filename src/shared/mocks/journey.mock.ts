import type {
  JourneyController,
  JourneyEvent,
  JourneyEventType,
  JourneySnapshot,
} from "../contracts";
import { createEmitter } from "../utils/emitter";

const INITIAL: JourneySnapshot = {
  state: "idle",
  elapsedMs: 0,
  durationMs: 5 * 60_000,
  stepIndex: 0,
  stepCount: 5,
  lastEvent: null,
};

/**
 * JourneyController factice : pas de minuterie, pas d'événement automatique.
 * start/stop/reset changent l'état ; trigger() émet l'événement (source "manual").
 */
export function createMockJourney(): JourneyController {
  let snapshot: JourneySnapshot = { ...INITIAL };
  const snapshots = createEmitter<JourneySnapshot>();
  const events = createEmitter<JourneyEvent>();

  const set = (patch: Partial<JourneySnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    snapshots.emit(snapshot);
  };

  return {
    getSnapshot: () => snapshot,
    start: () => set({ state: "boarding" }),
    stop: () => set({ state: "completed" }),
    reset: () => set({ ...INITIAL }),
    trigger(type: JourneyEventType) {
      const event: JourneyEvent = { type, source: "manual", at: Date.now() };
      set({ lastEvent: event });
      events.emit(event);
    },
    subscribe: snapshots.subscribe,
    onEvent: events.subscribe,
  };
}
