import { describe, expect, it } from "vitest";
import { riddlePoints, treasureTotal } from "./scoring";

describe("riddlePoints (OU-2)", () => {
  it("suit le barème 100 − 20 × indices", () => {
    expect(riddlePoints(0)).toBe(100);
    expect(riddlePoints(1)).toBe(80);
    expect(riddlePoints(2)).toBe(60);
    expect(riddlePoints(3)).toBe(40);
  });

  it("ne descend jamais sous 20", () => {
    expect(riddlePoints(4)).toBe(20);
    expect(riddlePoints(10)).toBe(20);
  });

  it("ramène les valeurs invalides à un nombre d'indices sûr", () => {
    expect(riddlePoints(-2)).toBe(100);
    expect(riddlePoints(1.9)).toBe(80);
    expect(riddlePoints(Number.NaN)).toBe(100);
  });
});

describe("treasureTotal (OU-2)", () => {
  it("additionne uniquement les énigmes résolues", () => {
    const hints = { "riddle-01": 0, "riddle-02": 2, "riddle-03": 3 };
    expect(treasureTotal(["riddle-01", "riddle-02"], hints)).toBe(160);
  });

  it("compte 0 indice si l'énigme n'a pas d'entrée", () => {
    expect(treasureTotal(["riddle-05"], {})).toBe(100);
  });

  it("ne compte pas deux fois une énigme résolue en double", () => {
    expect(treasureTotal(["riddle-01", "riddle-01"], { "riddle-01": 1 })).toBe(80);
  });

  it("vaut 0 sans énigme résolue", () => {
    expect(treasureTotal([], { "riddle-01": 1 })).toBe(0);
  });
});
