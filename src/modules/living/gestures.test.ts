import { describe, expect, it } from "vitest";
import { findObject } from "../../content/museum";
import { clampTilt, firstSentence, KEY_STEP, MAX_TILT, stepTilt, tiltFromDrag } from "./gestures";
import { RELICS } from "./relics";

describe("gestes du Living Museum", () => {
  it("la rotation reste entre -MAX_TILT et +MAX_TILT", () => {
    expect(clampTilt(100)).toBe(MAX_TILT);
    expect(clampTilt(-100)).toBe(-MAX_TILT);
    expect(clampTilt(12)).toBe(12);
  });

  it("glisser d'un quart de largeur tourne de 22,5° ; vers la gauche, dans l'autre sens", () => {
    expect(tiltFromDrag(0, 50, 200)).toBeCloseTo(22.5);
    expect(tiltFromDrag(0, -50, 200)).toBeCloseTo(-22.5);
    expect(tiltFromDrag(10, 400, 200)).toBe(MAX_TILT);
    expect(tiltFromDrag(5, 30, 0)).toBe(5);
  });

  it("une flèche du clavier tourne d'un pas, sans dépasser la borne", () => {
    expect(stepTilt(0, 1)).toBe(KEY_STEP);
    expect(stepTilt(0, -1)).toBe(-KEY_STEP);
    expect(stepTilt(MAX_TILT, 1)).toBe(MAX_TILT);
  });

  it("firstSentence garde la première phrase, ponctuation comprise", () => {
    expect(firstSentence("Un. Deux.")).toBe("Un.");
    expect(firstSentence("  Sans point final  ")).toBe("Sans point final");
    expect(firstSentence("Le 9 janvier 2007, Apple présente l'iPhone : un écran. Suite.")).toBe(
      "Le 9 janvier 2007, Apple présente l'iPhone : un écran.",
    );
  });

  it.each(RELICS.map((r) => r.objectId))("%s raconte une phrase non vide, dans les deux langues", (id) => {
    const object = findObject(id);
    expect(object).toBeDefined();
    if (!object) return;
    for (const lang of ["fr", "en"] as const) {
      const sentence = firstSentence(object.details[lang]);
      expect(sentence.length).toBeGreaterThan(20);
      expect(object.details[lang].startsWith(sentence)).toBe(true);
    }
  });
});
