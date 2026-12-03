import { describe, expect, it } from "vitest";
import { gamesMessages } from "./games.messages";

describe("gamesMessages", () => {
  it("a exactement les mêmes clés en français et en anglais", () => {
    expect(Object.keys(gamesMessages.en).sort()).toEqual(Object.keys(gamesMessages.fr).sort());
  });

  it("n'a aucun texte vide", () => {
    for (const lang of ["fr", "en"] as const) {
      for (const [key, value] of Object.entries(gamesMessages[lang])) {
        expect(value.trim(), `${lang}.${key}`).not.toBe("");
      }
    }
  });

  it("garde les mêmes variables {x} dans les deux langues", () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    const fr: Record<string, string> = gamesMessages.fr;
    const en: Record<string, string> = gamesMessages.en;
    for (const key of Object.keys(fr)) {
      expect(vars(en[key] ?? ""), key).toEqual(vars(fr[key] ?? ""));
    }
  });
});
