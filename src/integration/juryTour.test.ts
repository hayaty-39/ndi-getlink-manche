import { describe, expect, it } from "vitest";
import { clampStep, formatTourClock, startOfStep, TOUR_STEPS, tourTotalMs, type TourAction } from "./juryTour";

const actions = (): TourAction[] => TOUR_STEPS.flatMap((s) => [...s.actions]);

describe("mode jury : la visite guidée (HA-14)", () => {
  it("dure 3 minutes au plus", () => {
    expect(tourTotalMs(TOUR_STEPS)).toBeLessThanOrEqual(180_000);
    expect(tourTotalMs(TOUR_STEPS)).toBeGreaterThanOrEqual(150_000);
  });

  it("déclenche les 5 événements officiels, dans l'ordre du défi", () => {
    const events = actions().flatMap((a) => (a.kind === "event" ? [a.type] : []));
    expect(events).toEqual(["ROUGH_SEA", "TUNNEL_ENTRY", "UK_CONTROL", "FRANCE_RETURN", "FAMILY_BREAK"]);
  });

  it("démarre la traversée avant le premier événement", () => {
    const list = actions();
    const start = list.findIndex((a) => a.kind === "journeyStart");
    const firstEvent = list.findIndex((a) => a.kind === "event");
    expect(start).toBeGreaterThanOrEqual(0);
    expect(start).toBeLessThan(firstEvent);
  });

  it("montre une relique, une projection, un jeu", () => {
    const routes = actions().flatMap((a) => (a.kind === "go" ? [a.to] : []));
    expect(routes.some((r) => r.name === "room" && r.objectId)).toBe(true);
    expect(routes.some((r) => r.name === "timeline" && (r.year ?? 0) > 2026)).toBe(true);
    expect(routes.some((r) => ["hunt", "quiz", "duel", "party"].includes(r.name))).toBe(true);
  });

  it("coupe le réseau en SIMULATION puis finit toujours sur le réseau réel", () => {
    const net = actions().flatMap((a) => (a.kind === "network" ? [a.state] : []));
    expect(net[0]).toBe("offline");
    expect(net[net.length - 1]).toBeNull();
  });

  it("a des identifiants uniques (une clé de texte par étape)", () => {
    const ids = TOUR_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("ne sort jamais de la visite et calcule le temps écoulé", () => {
    expect(clampStep(TOUR_STEPS, -3)).toBe(0);
    expect(clampStep(TOUR_STEPS, 99)).toBe(TOUR_STEPS.length - 1);
    expect(startOfStep(TOUR_STEPS, 0)).toBe(0);
    expect(startOfStep(TOUR_STEPS, 1)).toBe(TOUR_STEPS[0]!.ms);
    expect(formatTourClock(180_000)).toBe("3:00");
    expect(formatTourClock(72_400)).toBe("1:12");
  });
});
