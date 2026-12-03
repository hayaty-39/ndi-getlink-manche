import { describe, expect, it } from "vitest";
import { quizQuestions } from "../../content/games";
import { answerQuestion, createQuizMatch, currentQuestionId, currentTeam, type QuizMatchState } from "./quizMatch";
import {
  bestQuizScore,
  cleanTeamName,
  findQuestion,
  isDefaultTeamName,
  lanternGlow,
  matchScoreEntries,
  maxScoreFor,
  MAX_TEAM_NAME,
  pluralKey,
  quizOrder,
} from "./quizLogic";

/** Joue toute la partie : l'équipe 0 répond toujours juste, l'équipe 1 seulement aux questions faciles. */
function playFullMatch(): QuizMatchState {
  let state = createQuizMatch(["Bleus", "Dorés"], quizOrder());
  for (;;) {
    const q = findQuestion(currentQuestionId(state));
    if (!q) return state;
    const right = currentTeam(state) === 0 || q.level === "easy";
    state = answerQuestion(state, q, right ? q.correctIndex : null, 3000);
  }
}

describe("quizOrder", () => {
  it("contient les 18 questions, une seule fois chacune", () => {
    const order = quizOrder();
    expect(order).toHaveLength(18);
    expect(new Set(order).size).toBe(18);
    expect([...order].sort()).toEqual(quizQuestions.map((q) => q.id).sort());
  });

  it("va du facile au difficile", () => {
    const levels = quizOrder().map((id) => findQuestion(id)?.level);
    expect(levels.slice(0, 6).every((l) => l === "easy")).toBe(true);
    expect(levels.slice(6, 12).every((l) => l === "medium")).toBe(true);
    expect(levels.slice(12).every((l) => l === "hard")).toBe(true);
  });

  it("donne à chaque équipe 3 questions par niveau (alternance i % 2)", () => {
    const order = quizOrder();
    for (const team of [0, 1]) {
      const levels = order.filter((_, i) => i % 2 === team).map((id) => findQuestion(id)?.level);
      expect(levels.filter((l) => l === "easy")).toHaveLength(3);
      expect(levels.filter((l) => l === "medium")).toHaveLength(3);
      expect(levels.filter((l) => l === "hard")).toHaveLength(3);
    }
  });
});

describe("findQuestion", () => {
  it("renvoie undefined pour null ou un id inconnu", () => {
    expect(findQuestion(null)).toBeUndefined();
    expect(findQuestion("nope")).toBeUndefined();
    expect(findQuestion("quiz-easy-01")?.id).toBe("quiz-easy-01");
  });
});

describe("cleanTeamName", () => {
  it("retire les espaces superflus et garde le nom par défaut si vide", () => {
    expect(cleanTeamName("  Les   Dupont ", "Équipe 1")).toBe("Les Dupont");
    expect(cleanTeamName("   ", "Équipe 1")).toBe("Équipe 1");
  });

  it("coupe à 20 caractères", () => {
    const name = cleanTeamName("x".repeat(40), "Équipe 1");
    expect(name).toHaveLength(MAX_TEAM_NAME);
  });
});

describe("scores", () => {
  it("calcule le maximum par équipe et l'éclat des lanternes", () => {
    const start = createQuizMatch(["A", "B"], quizOrder());
    expect(maxScoreFor(start, 0)).toBe(9);
    expect(maxScoreFor(start, 1)).toBe(9);
    expect(lanternGlow(start, 0)).toBe(0);

    const end = playFullMatch();
    expect(end.scores).toEqual([9, 3]);
    expect(lanternGlow(end, 0)).toBe(1);
    expect(lanternGlow(end, 1)).toBeCloseTo(3 / 9);
  });

  it("garde le meilleur score entre la partie et le record enregistré", () => {
    const end = playFullMatch();
    expect(bestQuizScore(end, 0)).toBe(9);
    expect(bestQuizScore(end, 12)).toBe(12);
  });

  it("produit un ScoreEntry par équipe", () => {
    const end = playFullMatch();
    let n = 0;
    const [a, b] = matchScoreEntries(end, { lang: "fr", durationMs: 1234, now: 99, makeId: () => `id-${++n}` });
    expect(a).toEqual({
      id: "id-1",
      game: "quiz",
      label: "Bleus",
      score: 9,
      correct: 9,
      total: 9,
      durationMs: 1234,
      lang: "fr",
      createdAt: 99,
    });
    expect(b).toMatchObject({ id: "id-2", label: "Dorés", score: 3, correct: 3, total: 9 });
  });
});

describe("pluralKey", () => {
  it("suit la règle française (0 et 1 au singulier) et anglaise (1 seul)", () => {
    expect([0, 1, 2].map((n) => pluralKey("fr", n))).toEqual(["one", "one", "other"]);
    expect([0, 1, 2].map((n) => pluralKey("en", n))).toEqual(["other", "one", "other"]);
  });
});

describe("isDefaultTeamName", () => {
  it("reconnaît les noms par défaut en FR et en EN, pour la bonne équipe seulement", () => {
    expect(isDefaultTeamName("Équipe 1", 0)).toBe(true);
    expect(isDefaultTeamName("Team 2", 1)).toBe(true);
    expect(isDefaultTeamName("Team 1", 1)).toBe(false);
    expect(isDefaultTeamName("Les Dupont", 0)).toBe(false);
  });
});
