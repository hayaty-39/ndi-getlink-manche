import { describe, expect, it, vi } from "vitest";
import type { JourneyEventType } from "../shared/contracts";
import { createMockJourney, createMockNetwork } from "../shared/mocks";
import type { Route } from "../app/router";
import { createJuryTour } from "./juryTourController";
import type { TourStep } from "./juryTour";

const STEPS: TourStep[] = [
  { id: "a", ms: 1_000, actions: [{ kind: "go", to: { name: "home" } }] },
  { id: "b", ms: 2_000, actions: [{ kind: "journeyStart" }, { kind: "event", type: "ROUGH_SEA" }] },
  { id: "c", ms: 1_000, actions: [{ kind: "network", state: "offline" }] },
];

/** Horloge et minuteurs à la main : le test avance le temps lui-même. */
function setup() {
  let clock = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  let nextId = 1;
  const network = createMockNetwork();
  const journey = createMockJourney();
  const events: JourneyEventType[] = [];
  journey.onEvent((e) => events.push(e.type));
  const routes: Route[] = [];
  const tour = createJuryTour({
    services: { network, journey },
    go: (r) => routes.push(r),
    steps: STEPS,
    now: () => clock,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { at: clock + ms, fn });
      return id;
    },
    clearTimer: (id) => timers.delete(id as number),
  });
  const advance = (ms: number) => {
    clock += ms;
    for (const [id, t] of [...timers]) {
      if (t.at <= clock) {
        timers.delete(id);
        t.fn();
      }
    }
  };
  return { tour, network, journey, events, routes, advance };
}

describe("contrôleur du mode jury (HA-14)", () => {
  it("enchaîne les étapes tout seul et finit sur le réseau réel", () => {
    const { tour, network, events, routes, advance } = setup();
    tour.start();
    expect(tour.getSnapshot()).toMatchObject({ running: true, index: 0 });
    expect(routes).toEqual([{ name: "home" }]);

    advance(1_000);
    expect(tour.getSnapshot().index).toBe(1);
    expect(events).toEqual(["ROUGH_SEA"]);

    advance(2_000);
    expect(tour.getSnapshot().index).toBe(2);
    expect(network.isSimulated()).toBe(true);
    expect(network.getState()).toBe("offline");

    advance(1_000);
    expect(tour.getSnapshot().running).toBe(false);
    expect(network.isSimulated()).toBe(false);
  });

  it("la pause garde le temps restant de l'étape", () => {
    const { tour, advance } = setup();
    tour.start();
    tour.next(); // étape b : 2 s
    advance(500);
    tour.pause();
    advance(10_000); // en pause : rien ne bouge
    expect(tour.getSnapshot()).toMatchObject({ index: 1, paused: true, remainingMs: 1_500 });
    tour.resume();
    advance(1_499);
    expect(tour.getSnapshot().index).toBe(1);
    advance(1);
    expect(tour.getSnapshot().index).toBe(2);
  });

  it("Quitter pendant la coupure simulée rend le réseau réel", () => {
    const { tour, network } = setup();
    tour.start();
    tour.next();
    tour.next();
    expect(network.isSimulated()).toBe(true);
    tour.stop();
    expect(network.isSimulated()).toBe(false);
    expect(tour.getSnapshot().running).toBe(false);
  });

  it("Précédent ne sort pas de la visite ; Suivant à la fin termine", () => {
    const { tour } = setup();
    tour.start();
    tour.prev();
    expect(tour.getSnapshot().index).toBe(0);
    tour.next();
    tour.next();
    tour.next();
    expect(tour.getSnapshot().running).toBe(false);
  });

  it("ne fait rien tant qu'elle n'est pas lancée", () => {
    const { tour, routes } = setup();
    const listener = vi.fn();
    tour.subscribe(listener);
    tour.next();
    tour.pause();
    tour.stop();
    expect(routes).toEqual([]);
    expect(listener).not.toHaveBeenCalled();
  });
});
