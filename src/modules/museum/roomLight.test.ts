import { describe, expect, it } from "vitest";
import { lightLevel, seenIn } from "./roomLight";

describe("le musée qui s'éclaire (HA-13)", () => {
  it("visible après 1, 2 et 4 fiches sur 4", () => {
    expect(lightLevel(0, 4)).toBe(0);
    expect(lightLevel(1, 4)).toBe(1);
    expect(lightLevel(2, 4)).toBe(2);
    expect(lightLevel(3, 4)).toBe(2);
    expect(lightLevel(4, 4)).toBe(3);
  });

  it("reste dans le noir pour une salle vide", () => {
    expect(lightLevel(0, 0)).toBe(0);
    expect(lightLevel(2, 0)).toBe(0);
  });

  it("ne dépasse jamais « illuminée »", () => {
    expect(lightLevel(6, 4)).toBe(3);
  });

  it("ne compte que les fiches de la salle", () => {
    expect(seenIn(["a", "b", "c"], new Set(["a", "c", "z"]))).toBe(2);
    expect(seenIn([], new Set(["a"]))).toBe(0);
  });
});
