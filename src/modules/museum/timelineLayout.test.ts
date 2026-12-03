import { describe, expect, it } from "vitest";
import { PROJECTION_AFTER, timeline, TIMELINE_END, TIMELINE_START } from "../../content/museum";
import {
  digitsOf,
  dragPosition,
  filterEntries,
  frontierPosition,
  layoutPositions,
  nearestYear,
  pickYear,
  stepYear,
  yearsOf,
} from "./timelineLayout";

describe("frise (HA-4)", () => {
  it("filtre par catégorie", () => {
    const discoveries = filterEntries(timeline, "discovery");
    expect(discoveries.length).toBeGreaterThan(0);
    expect(discoveries.every((e) => e.category === "discovery")).toBe(true);
    expect(filterEntries(timeline)).toHaveLength(timeline.length);
  });

  it("donne des années distinctes et triées", () => {
    expect(yearsOf([{ year: 2015 }, { year: 2007 }, { year: 2015 }] as never)).toEqual([2007, 2015]);
  });

  it("choisit l'année voulue, sinon la plus proche", () => {
    const years = [2007, 2012, 2020];
    expect(pickYear(years, 2012)).toBe(2012);
    expect(pickYear(years, 2017)).toBe(2020);
    expect(pickYear(years, 2016)).toBe(2012);
    expect(pickYear([2012, 2016], 2014)).toBe(2012); // égalité : la plus ancienne
    expect(pickYear(years)).toBe(2007);
    expect(pickYear([], 2012)).toBeNull();
  });

  it("place les années dans l'ordre, de 0 à 1, avec un écart minimal", () => {
    const years = yearsOf(timeline);
    const pos = layoutPositions(years, TIMELINE_START, TIMELINE_END, 0.05);
    const values = years.map((y) => pos.get(y) ?? -1);
    expect(values[0]).toBe(0);
    expect(values[values.length - 1]).toBe(1);
    for (let i = 1; i < values.length; i++) {
      expect((values[i] ?? 0) - (values[i - 1] ?? 0)).toBeGreaterThanOrEqual(0.05 / 1.5);
    }
  });

  it("place la frontière des projections entre le réel et le futur", () => {
    const years = [2020, 2022, 2038, 2046];
    const pos = layoutPositions(years, TIMELINE_START, TIMELINE_END, 0.05);
    const frontier = frontierPosition(years, pos, PROJECTION_AFTER);
    expect(frontier).not.toBeNull();
    expect(frontier ?? 0).toBeGreaterThan(pos.get(2022) ?? 1);
    expect(frontier ?? 1).toBeLessThan(pos.get(2038) ?? 0);
    expect(frontierPosition([2007, 2012], pos, PROJECTION_AFTER)).toBeNull();
  });
});

describe("machine à remonter le temps (HA-12)", () => {
  const years = [2006, 2007, 2012, 2015, 2038];

  it("trouve l'année la plus proche d'une position du cadran", () => {
    expect(nearestYear(years, 2013.2)).toBe(2012);
    expect(nearestYear(years, 2014)).toBe(2015);
    expect(nearestYear(years, 2030)).toBe(2038);
    expect(nearestYear([], 2010)).toBeNull();
  });

  it("passe à l'année voisine et reste sur place aux bouts", () => {
    expect(stepYear(years, 2012, 1)).toBe(2015);
    expect(stepYear(years, 2012, -1)).toBe(2007);
    expect(stepYear(years, 2006, -1)).toBe(2006);
    expect(stepYear(years, 2038, 1)).toBe(2038);
    expect(stepYear(years, 2010, 1)).toBe(2012); // année absente : on se cale sur la plus proche
  });

  it("tourne le cadran : glisser vers la gauche avance dans le temps, borné", () => {
    expect(dragPosition(2015, -28, 14, 2006, 2046)).toBe(2017);
    expect(dragPosition(2015, 70, 14, 2006, 2046)).toBe(2010);
    expect(dragPosition(2045, -100, 14, 2006, 2046)).toBe(2046);
    expect(dragPosition(2007, 100, 14, 2006, 2046)).toBe(2006);
  });

  it("découpe une année en chiffres pour le compteur", () => {
    expect(digitsOf(2015)).toEqual([2, 0, 1, 5]);
    expect(digitsOf(2046.4)).toEqual([2, 0, 4, 6]);
  });
});
