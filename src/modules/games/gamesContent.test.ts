import { describe, expect, it } from "vitest";
import {
  findRiddle,
  QUIZ_PER_LEVEL,
  quizByLevel,
  quizQuestions,
  RIDDLE_COUNT,
  treasureRiddles,
} from "../../content/games";

type L = { fr: string; en: string };
const LANGS = ["fr", "en"] as const;
const filled = (s: L) => s.fr.trim() !== "" && s.en.trim() !== "";
const maxLen = (s: L, n: number) => s.fr.length <= n && s.en.length <= n;
const PROJECTION_YEAR = /\b20(2[7-9]|[3-9]\d)\b/;

describe("contenu des jeux (OU-1) : énigmes", () => {
  it("contient 5 énigmes d'ordre 1 à 5 et d'ids uniques", () => {
    expect(treasureRiddles).toHaveLength(RIDDLE_COUNT);
    expect(treasureRiddles.map((r) => r.order)).toEqual([1, 2, 3, 4, 5]);
    const ids = treasureRiddles.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(findRiddle(id)?.id).toBe(id));
  });

  it("a 3 indices, 4 choix, basePoints 100 et une réponse égale au bon choix", () => {
    treasureRiddles.forEach((r) => {
      expect(r.hints, r.id).toHaveLength(3);
      expect(r.basePoints, r.id).toBe(100);
      expect(r.choices, r.id).toHaveLength(4);
      const i = r.correctIndex ?? -1;
      expect(i, r.id).toBeGreaterThanOrEqual(0);
      expect(i, r.id).toBeLessThan(4);
      expect(r.choices?.[i], r.id).toEqual(r.answer);
    });
  });

  it("a des textes FR/EN non vides et dans les limites de longueur", () => {
    treasureRiddles.forEach((r) => {
      expect(filled(r.question) && maxLen(r.question, 160), r.id).toBe(true);
      expect(filled(r.answer), r.id).toBe(true);
      r.hints.forEach((h) => expect(filled(h) && maxLen(h, 120), r.id).toBe(true));
      r.choices?.forEach((c) => expect(filled(c), r.id).toBe(true));
    });
  });

  it("ne révèle jamais la réponse dans un indice", () => {
    treasureRiddles.forEach((r) => {
      r.hints.forEach((h) =>
        LANGS.forEach((lang) =>
          expect(h[lang].toLowerCase(), `${r.id} ${lang}`).not.toContain(r.answer[lang].toLowerCase()),
        ),
      );
    });
  });
});

describe("contenu des jeux (OU-1) : quiz", () => {
  it("contient 18 questions, 6 par niveau, ids uniques et bien formés", () => {
    expect(quizQuestions).toHaveLength(3 * QUIZ_PER_LEVEL);
    (["easy", "medium", "hard"] as const).forEach((level) => {
      const qs = quizByLevel(level);
      expect(qs).toHaveLength(QUIZ_PER_LEVEL);
      qs.forEach((q) => expect(q.id).toMatch(new RegExp(`^quiz-${level}-0[1-6]$`)));
    });
    const ids = quizQuestions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("a des textes FR/EN non vides et dans les limites de longueur", () => {
    quizQuestions.forEach((q) => {
      expect(filled(q.text) && maxLen(q.text, 140), q.id).toBe(true);
      q.choices.forEach((c) => expect(filled(c) && maxLen(c, 40), q.id).toBe(true));
    });
  });

  it("répartit les bonnes réponses (4 ou 5 fois chaque index, jamais 3 de suite)", () => {
    const indexes = quizQuestions.map((q) => q.correctIndex);
    [0, 1, 2, 3].forEach((i) => expect([4, 5]).toContain(indexes.filter((x) => x === i).length));
    const runs = indexes.join("");
    expect(runs).not.toMatch(/(\d)\1\1/);
  });
});

describe("contenu des jeux (OU-1) : vérité", () => {
  it("donne une source non vide à chaque énigme et chaque question", () => {
    treasureRiddles.forEach((r) => expect(r.source.trim(), r.id).not.toBe(""));
    quizQuestions.forEach((q) => expect((q.source ?? "").trim(), q.id).not.toBe(""));
  });

  it("ne mentionne aucune année après 2026 (pas de projection dans les jeux)", () => {
    const texts: string[] = [];
    treasureRiddles.forEach((r) => {
      [r.question, r.answer, ...r.hints, ...(r.choices ?? [])].forEach((s) => texts.push(s.fr, s.en));
      texts.push(r.source);
    });
    quizQuestions.forEach((q) => {
      [q.text, ...q.choices].forEach((s) => texts.push(s.fr, s.en));
      texts.push(q.source ?? "");
    });
    texts.forEach((t) => expect(t).not.toMatch(PROJECTION_YEAR));
  });
});
