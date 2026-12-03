import { describe, expect, it } from "vitest";
import { isTimeUp, remainingMs, secondsLeft } from "./quizTimer";

const T0 = 1_000_000;

describe("chrono du quiz (OU-2)", () => {
  it("part de 20 s", () => {
    expect(remainingMs(T0, T0)).toBe(20_000);
    expect(secondsLeft(T0, T0)).toBe(20);
    expect(isTimeUp(T0, T0)).toBe(false);
  });

  it("décompte le temps écoulé", () => {
    expect(remainingMs(T0, T0 + 7_500)).toBe(12_500);
    expect(secondsLeft(T0, T0 + 7_500)).toBe(13);
  });

  it("affiche 1 jusqu'à la dernière milliseconde", () => {
    expect(secondsLeft(T0, T0 + 19_999)).toBe(1);
    expect(isTimeUp(T0, T0 + 19_999)).toBe(false);
  });

  it("s'arrête à 0 à 20 s et au-delà", () => {
    expect(remainingMs(T0, T0 + 20_000)).toBe(0);
    expect(isTimeUp(T0, T0 + 20_000)).toBe(true);
    expect(remainingMs(T0, T0 + 60_000)).toBe(0);
    expect(secondsLeft(T0, T0 + 60_000)).toBe(0);
  });

  it("ne dépasse jamais la limite si l'horloge recule", () => {
    expect(remainingMs(T0, T0 - 5_000)).toBe(20_000);
  });

  it("accepte une autre limite", () => {
    expect(remainingMs(T0, T0 + 1_000, 5_000)).toBe(4_000);
  });
});
