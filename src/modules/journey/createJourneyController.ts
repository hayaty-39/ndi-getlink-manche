import type {
  JourneyController,
  JourneyEvent,
  JourneyEventType,
  JourneySnapshot,
  JourneyState,
  Services,
} from "../../shared/contracts";
import { createEmitter } from "../../shared/utils/emitter";
import { createJourneyEffects, type EffectsDocument } from "./journeyEffects";
import {
  BOARDING_AT,
  DEFAULT_DURATION_MS,
  DEFAULT_TICK_MS,
  JOURNEY_TIMELINE,
  laterState,
} from "./journeyTimeline";

export interface JourneyControllerOptions {
  /** Durée indicative de la traversée (défaut : 5 min). */
  durationMs?: number;
  /** Intervalle de mise à jour de l'horloge (défaut : 1 s). */
  tickMs?: number;
  /** Horloge injectable (défaut : Date.now). */
  now?: () => number;
  /**
   * Document sur lequel appliquer le thème et le tremblement (défaut : `document` du navigateur s'il existe).
   * `null` : aucun effet DOM (la langue change quand même).
   */
  doc?: EffectsDocument | null;
}

const RUNNING: readonly JourneyState[] = ["preparing", "boarding", "tunnel", "returning"];

/**
 * Contrôleur de la traversée (KH-1).
 *
 * - Machine d'états : idle → preparing → boarding → tunnel → returning → completed (jamais en arrière).
 * - Horloge : elapsedMs est calculé à partir de l'heure de départ (pas en comptant les ticks),
 *   donc un onglet en arrière-plan (minuteries ralenties) rattrape les événements manqués, dans l'ordre.
 * - Séquence automatique : les 5 événements de JOURNEY_TIMELINE, chacun au plus une fois par traversée.
 * - trigger() manuel (panneau démo) : émet toujours l'événement ; pendant une traversée, il compte comme
 *   « fait » (la séquence auto ne le rejoue pas) et fait avancer l'état si besoin, sans jamais le faire reculer.
 *
 * Effets globaux (KH-3, voir journeyEffects.ts) : appliqués ici, avant la diffusion de l'événement, pour
 * qu'ils marchent même quand l'écran de traversée n'est pas affiché. reset() revient au thème clair.
 * Les effets propres à l'écran (tampon, tunnel, pause en famille) sont dans JourneyExperience.
 */
export function createJourneyController(
  services: Pick<Services, "language" | "network">,
  options: JourneyControllerOptions = {},
): JourneyController {
  const durationMs = options.durationMs ?? DEFAULT_DURATION_MS;
  const tickMs = options.tickMs ?? DEFAULT_TICK_MS;
  const now = options.now ?? Date.now;
  const doc =
    options.doc !== undefined
      ? options.doc
      : typeof document !== "undefined"
        ? document
        : null;
  const effects = createJourneyEffects(services.language, doc);

  const initial = (): JourneySnapshot => ({
    state: "idle",
    elapsedMs: 0,
    durationMs,
    stepIndex: 0,
    stepCount: JOURNEY_TIMELINE.length,
    lastEvent: null,
  });

  let snapshot: JourneySnapshot = initial();
  let startedAt: number | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  const fired = new Set<JourneyEventType>();

  const snapshots = createEmitter<JourneySnapshot>();
  const events = createEmitter<JourneyEvent>();

  const isRunning = () => RUNNING.includes(snapshot.state);

  const clearTimer = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };

  const publish = (patch: Partial<JourneySnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    snapshots.emit(snapshot);
  };

  /** Enregistre un événement (auto ou manuel) puis le diffuse. */
  const fire = (type: JourneyEventType, source: JourneyEvent["source"]) => {
    const event: JourneyEvent = { type, source, at: now() };
    const patch: Partial<JourneySnapshot> = { lastEvent: event };
    if (isRunning()) {
      fired.add(type);
      patch.stepIndex = fired.size;
      const enters = JOURNEY_TIMELINE.find((s) => s.type === type)?.enters;
      if (enters) patch.state = laterState(snapshot.state, enters);
    }
    publish(patch);
    effects.apply(event);
    events.emit(event);
  };

  const tick = () => {
    if (startedAt === null || !isRunning()) return;
    const elapsedMs = Math.min(Math.max(now() - startedAt, 0), durationMs);

    let state = snapshot.state;
    if (elapsedMs >= BOARDING_AT * durationMs) state = laterState(state, "boarding");
    publish({ elapsedMs, state });

    for (const step of JOURNEY_TIMELINE) {
      if (!isRunning()) break;
      if (!fired.has(step.type) && elapsedMs >= step.at * durationMs) fire(step.type, "auto");
    }

    if (elapsedMs >= durationMs) {
      clearTimer();
      publish({ state: "completed" });
    }
  };

  return {
    getSnapshot: () => snapshot,

    start() {
      if (isRunning()) return;
      clearTimer();
      fired.clear();
      // Un événement démo déclenché avant le départ (ex. TUNNEL_ENTRY) ne doit pas fausser la traversée.
      effects.clear();
      startedAt = now();
      publish({ ...initial(), state: "preparing" });
      timer = setInterval(tick, tickMs);
      tick();
    },

    stop() {
      clearTimer();
      if (!isRunning()) return;
      tick(); // fige elapsedMs à l'instant de l'arrêt
      if (isRunning()) publish({ state: "completed" });
    },

    reset() {
      clearTimer();
      startedAt = null;
      fired.clear();
      effects.clear();
      publish(initial());
    },

    trigger(type) {
      fire(type, "manual");
    },

    subscribe: snapshots.subscribe,
    onEvent: events.subscribe,
  };
}
