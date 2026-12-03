import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JourneyEvent, JourneyEventType, JourneyState } from "../../shared/contracts";
import { createLanguageService } from "../../shared/i18n";
import { createMockNetwork } from "../../shared/mocks";
import { createJourneyController } from "./createJourneyController";

const DURATION = 100_000; // 100 s : 1 % = 1 s, facile à lire
const ORDER: JourneyEventType[] = [
  "ROUGH_SEA",
  "TUNNEL_ENTRY",
  "UK_CONTROL",
  "FRANCE_RETURN",
  "FAMILY_BREAK",
];

function setup() {
  const services = {
    language: createLanguageService({ doc: null }),
    network: createMockNetwork("offline"),
  };
  const controller = createJourneyController(services, { durationMs: DURATION, tickMs: 1_000 });
  const events: JourneyEvent[] = [];
  const states: JourneyState[] = [];
  controller.onEvent((e) => events.push(e));
  controller.subscribe((s) => {
    if (states[states.length - 1] !== s.state) states.push(s.state);
  });
  return { controller, events, states };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-03T20:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createJourneyController — état initial", () => {
  it("démarre en idle, sans événement", () => {
    const { controller } = setup();
    expect(controller.getSnapshot()).toEqual({
      state: "idle",
      elapsedMs: 0,
      durationMs: DURATION,
      stepIndex: 0,
      stepCount: 5,
      lastEvent: null,
    });
  });

  it("n'émet rien tant que start() n'est pas appelé", () => {
    const { events } = setup();
    vi.advanceTimersByTime(DURATION * 2);
    expect(events).toEqual([]);
  });
});

describe("createJourneyController — séquence automatique", () => {
  it("déroule les 5 événements dans l'ordre, une seule fois chacun, en source auto", () => {
    const { controller, events } = setup();
    controller.start();
    vi.advanceTimersByTime(DURATION + 5_000);
    expect(events.map((e) => e.type)).toEqual(ORDER);
    expect(events.every((e) => e.source === "auto")).toBe(true);
  });

  it("passe par tous les états dans l'ordre, sans jamais reculer", () => {
    const { controller, states } = setup();
    controller.start();
    vi.advanceTimersByTime(DURATION + 5_000);
    expect(states).toEqual(["preparing", "boarding", "tunnel", "returning", "completed"]);
  });

  it("chaque événement arrive à son moment et met à jour l'étape", () => {
    const { controller, events } = setup();
    controller.start();
    expect(controller.getSnapshot().state).toBe("preparing");

    vi.advanceTimersByTime(5_000); // 5 %
    expect(controller.getSnapshot().state).toBe("boarding");
    expect(events).toHaveLength(0);

    vi.advanceTimersByTime(10_000); // 15 %
    expect(events.map((e) => e.type)).toEqual(["ROUGH_SEA"]);
    expect(controller.getSnapshot().stepIndex).toBe(1);

    vi.advanceTimersByTime(15_000); // 30 %
    expect(controller.getSnapshot()).toMatchObject({ state: "tunnel", stepIndex: 2 });

    vi.advanceTimersByTime(20_000); // 50 %
    expect(controller.getSnapshot().lastEvent?.type).toBe("UK_CONTROL");

    vi.advanceTimersByTime(20_000); // 70 %
    expect(controller.getSnapshot()).toMatchObject({ state: "returning", stepIndex: 4 });

    vi.advanceTimersByTime(15_000); // 85 %
    expect(controller.getSnapshot()).toMatchObject({ stepIndex: 5 });
    expect(controller.getSnapshot().lastEvent?.type).toBe("FAMILY_BREAK");

    vi.advanceTimersByTime(15_000); // 100 %
    expect(controller.getSnapshot()).toMatchObject({ state: "completed", elapsedMs: DURATION });
  });

  it("l'horloge avance (elapsedMs) et s'arrête à la durée totale", () => {
    const { controller } = setup();
    controller.start();
    vi.advanceTimersByTime(42_000);
    expect(controller.getSnapshot().elapsedMs).toBe(42_000);
    vi.advanceTimersByTime(DURATION * 3);
    expect(controller.getSnapshot().elapsedMs).toBe(DURATION);
  });

  it("rattrape dans l'ordre les événements manqués si les minuteries ont été ralenties", () => {
    const { controller, events } = setup();
    controller.start();
    // Onglet en arrière-plan : l'heure avance de 60 % sans qu'aucun tick ne s'exécute.
    vi.setSystemTime(Date.now() + 60_000);
    vi.advanceTimersByTime(1_000);
    expect(events.map((e) => e.type)).toEqual(["ROUGH_SEA", "TUNNEL_ENTRY", "UK_CONTROL"]);
    expect(controller.getSnapshot().state).toBe("tunnel");
  });

  it("start() pendant une traversée ne la relance pas", () => {
    const { controller, events } = setup();
    controller.start();
    vi.advanceTimersByTime(20_000);
    controller.start();
    expect(controller.getSnapshot().elapsedMs).toBe(20_000);
    expect(events.map((e) => e.type)).toEqual(["ROUGH_SEA"]);
  });

  it("start() après une traversée terminée en relance une neuve", () => {
    const { controller, events } = setup();
    controller.start();
    vi.advanceTimersByTime(DURATION + 1_000);
    controller.start();
    expect(controller.getSnapshot()).toMatchObject({ state: "preparing", elapsedMs: 0, stepIndex: 0 });
    vi.advanceTimersByTime(DURATION + 1_000);
    expect(events.map((e) => e.type)).toEqual([...ORDER, ...ORDER]);
  });
});

describe("createJourneyController — stop() et reset()", () => {
  it("stop() termine la traversée et plus aucun événement n'arrive", () => {
    const { controller, events } = setup();
    controller.start();
    vi.advanceTimersByTime(20_000);
    controller.stop();
    expect(controller.getSnapshot()).toMatchObject({ state: "completed", elapsedMs: 20_000 });
    vi.advanceTimersByTime(DURATION);
    expect(events.map((e) => e.type)).toEqual(["ROUGH_SEA"]);
  });

  it("reset() revient à idle et coupe l'horloge", () => {
    const { controller, events } = setup();
    controller.start();
    vi.advanceTimersByTime(35_000);
    controller.reset();
    expect(controller.getSnapshot()).toMatchObject({
      state: "idle",
      elapsedMs: 0,
      stepIndex: 0,
      lastEvent: null,
    });
    vi.advanceTimersByTime(DURATION);
    expect(events).toHaveLength(2);
  });

  it("se désabonner arrête les notifications", () => {
    const { controller } = setup();
    const listener = vi.fn();
    const unsubscribe = controller.onEvent(listener);
    unsubscribe();
    controller.trigger("ROUGH_SEA");
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("createJourneyController — trigger() manuel (panneau démo)", () => {
  it.each(ORDER)("%s fonctionne seul, même sans traversée en cours", (type) => {
    const { controller, events } = setup();
    controller.trigger(type);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type, source: "manual" });
    expect(controller.getSnapshot().lastEvent).toMatchObject({ type, source: "manual" });
    // Hors traversée, l'état n'est pas modifié.
    expect(controller.getSnapshot()).toMatchObject({ state: "idle", stepIndex: 0 });
  });

  it("marche dans n'importe quel ordre et peut être répété", () => {
    const { controller, events } = setup();
    const reversed = [...ORDER].reverse();
    reversed.forEach((t) => controller.trigger(t));
    controller.trigger("ROUGH_SEA");
    expect(events.map((e) => e.type)).toEqual([...reversed, "ROUGH_SEA"]);
  });

  it("pendant la traversée : fait avancer l'état, compte l'étape, et la séquence auto ne le rejoue pas", () => {
    const { controller, events } = setup();
    controller.start();
    vi.advanceTimersByTime(6_000); // boarding
    controller.trigger("TUNNEL_ENTRY");
    expect(controller.getSnapshot()).toMatchObject({ state: "tunnel", stepIndex: 1 });

    vi.advanceTimersByTime(DURATION);
    const types = events.map((e) => e.type);
    expect(types.filter((t) => t === "TUNNEL_ENTRY")).toHaveLength(1);
    expect(types).toEqual(["TUNNEL_ENTRY", "ROUGH_SEA", "UK_CONTROL", "FRANCE_RETURN", "FAMILY_BREAK"]);
    expect(controller.getSnapshot()).toMatchObject({ state: "completed", stepIndex: 5 });
  });

  it("ne fait jamais reculer l'état (TUNNEL_ENTRY après FRANCE_RETURN)", () => {
    const { controller } = setup();
    controller.start();
    vi.advanceTimersByTime(6_000);
    controller.trigger("FRANCE_RETURN");
    expect(controller.getSnapshot().state).toBe("returning");
    controller.trigger("TUNNEL_ENTRY");
    expect(controller.getSnapshot().state).toBe("returning");
  });

  it("getSnapshot() est déjà à jour quand onEvent est appelé", () => {
    const { controller } = setup();
    controller.start();
    vi.advanceTimersByTime(6_000);
    let seen: string | undefined;
    controller.onEvent(() => {
      seen = controller.getSnapshot().state;
    });
    controller.trigger("TUNNEL_ENTRY");
    expect(seen).toBe("tunnel");
  });
});
