import { describe, expect, it } from "vitest";
import { JOURNEY_TIMELINE } from "./journeyTimeline";
import { farthestPosition, isReturning, ROUTE_KEYFRAMES, routePosition } from "./tunnelRoute";

describe("coupe du tunnel : position de la navette (aller-retour)", () => {
  it("part de Coquelles, atteint Folkestone à mi-parcours, revient à Coquelles", () => {
    expect(routePosition(0)).toBe(0);
    expect(routePosition(0.5)).toBe(1);
    expect(routePosition(1)).toBe(0);
  });

  it("reste entre 0 et 1, même avec une progression hors bornes", () => {
    for (const p of [-1, 0.2, 0.42, 0.66, 0.9, 2, Number.NaN]) {
      const u = routePosition(p);
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThanOrEqual(1);
    }
  });

  it("chaque événement de la traversée tombe sur un point clé du trajet", () => {
    const keys = new Map(ROUTE_KEYFRAMES.map(([p, u]) => [p, u]));
    for (const step of JOURNEY_TIMELINE) {
      expect(keys.has(step.at)).toBe(true);
      expect(routePosition(step.at)).toBeCloseTo(keys.get(step.at) ?? -1);
    }
  });

  it("aller puis retour : la navette avance, puis recule", () => {
    expect(routePosition(0.4)).toBeGreaterThan(routePosition(0.3));
    expect(routePosition(0.6)).toBeLessThan(routePosition(0.5));
    expect(isReturning(0.4)).toBe(false);
    expect(isReturning(0.6)).toBe(true);
  });

  it("le tunnel déjà parcouru reste allumé jusqu'au bout après Folkestone", () => {
    expect(farthestPosition(0.3)).toBeCloseTo(0.2);
    expect(farthestPosition(0.8)).toBe(1);
  });
});
