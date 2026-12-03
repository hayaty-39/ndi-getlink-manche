import type { AppServices } from "../shared/contracts";
import { createEmitter } from "../shared/utils/emitter";
import type { Route } from "../app/router";
import { clampStep, TOUR_STEPS, type TourStep } from "./juryTour";

export interface TourSnapshot {
  running: boolean;
  paused: boolean;
  index: number;
  /** Change à chaque entrée dans une étape (relance l'animation de la ligne de progression). */
  run: number;
  /** Temps restant dans l'étape au moment de la dernière pause (sinon la durée de l'étape). */
  remainingMs: number;
}

export interface JuryTour {
  getSnapshot(): TourSnapshot;
  subscribe(listener: (s: TourSnapshot) => void): () => void;
  start(): void;
  next(): void;
  prev(): void;
  pause(): void;
  resume(): void;
  /** Quitter : réseau réel, traversée remise à zéro. */
  stop(): void;
  readonly steps: readonly TourStep[];
}

export interface TourDeps {
  services: Pick<AppServices, "network" | "journey">;
  go(route: Route): void;
  steps?: readonly TourStep[];
  now?(): number;
  setTimer?(fn: () => void, ms: number): unknown;
  clearTimer?(id: unknown): void;
}

/**
 * Exécute la visite guidée (HA-14). Aucun faux succès : la coupure est une SIMULATION (affichée comme telle
 * par l'application), et la sync suit l'état simulé (ME-9). Quitter ou finir rend toujours le réseau réel.
 */
export function createJuryTour({
  services,
  go,
  steps = TOUR_STEPS,
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
}: TourDeps): JuryTour {
  const emitter = createEmitter<TourSnapshot>();
  let snapshot: TourSnapshot = { running: false, paused: false, index: 0, run: 0, remainingMs: 0 };
  let timer: unknown = null;
  let stepStartedAt = 0;

  const publish = (patch: Partial<TourSnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    emitter.emit(snapshot);
  };

  const cancel = () => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };

  const schedule = (ms: number) => {
    cancel();
    stepStartedAt = now();
    timer = setTimer(() => {
      timer = null;
      if (snapshot.index >= steps.length - 1) finish();
      else enter(snapshot.index + 1);
    }, ms);
  };

  const apply = (step: TourStep) => {
    for (const action of step.actions) {
      switch (action.kind) {
        case "go":
          go(action.to);
          break;
        case "journeyStart":
          services.journey.reset();
          services.journey.start();
          break;
        case "event":
          services.journey.trigger(action.type);
          break;
        case "network":
          services.network.simulate(action.state);
          break;
      }
    }
  };

  function enter(index: number) {
    const i = clampStep(steps, index);
    const step = steps[i];
    if (!step) return;
    apply(step);
    publish({ index: i, run: snapshot.run + 1, paused: false, remainingMs: step.ms });
    schedule(step.ms);
  }

  function finish() {
    cancel();
    services.network.simulate(null);
    services.journey.reset();
    publish({ running: false, paused: false });
  }

  return {
    steps,
    getSnapshot: () => snapshot,
    subscribe: emitter.subscribe,

    start() {
      services.network.simulate(null);
      services.journey.reset();
      publish({ running: true, run: snapshot.run });
      enter(0);
    },

    next() {
      if (!snapshot.running) return;
      if (snapshot.index >= steps.length - 1) finish();
      else enter(snapshot.index + 1);
    },

    prev() {
      if (!snapshot.running) return;
      enter(snapshot.index - 1);
    },

    pause() {
      if (!snapshot.running || snapshot.paused) return;
      cancel();
      const left = Math.max(snapshot.remainingMs - (now() - stepStartedAt), 0);
      publish({ paused: true, remainingMs: left });
    },

    resume() {
      if (!snapshot.running || !snapshot.paused) return;
      publish({ paused: false });
      schedule(snapshot.remainingMs);
    },

    stop() {
      if (!snapshot.running) return;
      finish();
    },
  };
}

/** Une seule visite par application : la page #/demo et la carte flottante partagent la même. */
const tours = new WeakMap<object, JuryTour>();
export function juryTourFor(services: AppServices, go: (route: Route) => void): JuryTour {
  let tour = tours.get(services);
  if (!tour) {
    tour = createJuryTour({ services, go });
    tours.set(services, tour);
  }
  return tour;
}
