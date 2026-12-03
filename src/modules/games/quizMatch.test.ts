import { describe, expect, it } from "vitest";
import { quizQuestions } from "../../content/games";
import type { QuizQuestion } from "../../shared/contracts";
import {
  answerQuestion,
  createQuizMatch,
  currentQuestionId,
  currentTeam,
  isFinished,
  questionsPlayedBy,
  winner,
  type QuizMatchState,
} from "./quizMatch";

const ids = quizQuestions.map((q) => q.id);
const newMatch = () => createQuizMatch(["Bleus", "Dorés"], ids);

function question(state: QuizMatchState): QuizQuestion {
  const q = quizQuestions.find((x) => x.id === currentQuestionId(state));
  if (!q) throw new Error("question introuvable");
  return q;
}
const right = (q: QuizQuestion) => q.correctIndex;
const wrong = (q: QuizQuestion) => (q.correctIndex + 1) % 4;

/** Joue toute la partie : `pick` choisit la réponse selon l'équipe. */
function playAll(pick: (team: 0 | 1, q: QuizQuestion) => number | null): QuizMatchState {
  let s = newMatch();
  while (!isFinished(s)) {
    const q = question(s);
    s = answerQuestion(s, q, pick(currentTeam(s), q), 3_000);
  }
  return s;
}

describe("partie de quiz à 2 équipes (OU-2)", () => {
  it("démarre à 0-0 avec l'équipe 0 sur la première question", () => {
    const s = newMatch();
    expect(s.scores).toEqual([0, 0]);
    expect(currentTeam(s)).toBe(0);
    expect(currentQuestionId(s)).toBe(ids[0]);
    expect(isFinished(s)).toBe(false);
  });

  it("alterne les équipes à chaque question", () => {
    let s = newMatch();
    const teams: number[] = [];
    for (let i = 0; i < 4; i++) {
      teams.push(currentTeam(s));
      s = answerQuestion(s, question(s), null, 20_000);
    }
    expect(teams).toEqual([0, 1, 0, 1]);
  });

  it("donne 1 point pour une bonne réponse dans les temps, 0 sinon", () => {
    let s = newMatch();
    s = answerQuestion(s, question(s), right(question(s)), 5_000); // équipe 0 : juste
    s = answerQuestion(s, question(s), wrong(question(s)), 5_000); // équipe 1 : faux
    s = answerQuestion(s, question(s), null, 20_000); // équipe 0 : pas de réponse
    expect(s.scores).toEqual([1, 0]);
    expect(s.correctCounts).toEqual([1, 0]);
    expect(s.answers.map((a) => a.correct)).toEqual([true, false, false]);
  });

  it("refuse une bonne réponse donnée après 20 s", () => {
    const s0 = newMatch();
    const s = answerQuestion(s0, question(s0), right(question(s0)), 20_001);
    expect(s.scores).toEqual([0, 0]);
    expect(s.answers[0]?.correct).toBe(false);
  });

  it("ignore une réponse à une autre question que la question en cours", () => {
    const s0 = newMatch();
    const other = quizQuestions[5];
    if (!other) throw new Error("contenu manquant");
    expect(answerQuestion(s0, other, other.correctIndex, 1_000)).toBe(s0);
  });

  it("ne modifie pas l'état précédent (immuable)", () => {
    const s0 = newMatch();
    answerQuestion(s0, question(s0), right(question(s0)), 1_000);
    expect(s0.scores).toEqual([0, 0]);
    expect(s0.index).toBe(0);
    expect(s0.answers).toHaveLength(0);
  });

  it("se termine après les 18 questions, 9 par équipe, et ignore les réponses suivantes", () => {
    const s = playAll(() => null);
    expect(isFinished(s)).toBe(true);
    expect(s.answers).toHaveLength(18);
    expect(questionsPlayedBy(s, 0)).toBe(9);
    expect(questionsPlayedBy(s, 1)).toBe(9);
    expect(currentQuestionId(s)).toBeNull();
    const last = quizQuestions[17];
    if (!last) throw new Error("contenu manquant");
    expect(answerQuestion(s, last, last.correctIndex, 1_000)).toBe(s);
  });

  it("désigne le gagnant, l'égalité, ou null avant la fin", () => {
    expect(winner(newMatch())).toBeNull();
    expect(winner(playAll((team, q) => (team === 1 ? right(q) : wrong(q))))).toBe(1);
    expect(winner(playAll((team, q) => (team === 0 ? right(q) : wrong(q))))).toBe(0);
    expect(winner(playAll((_, q) => right(q)))).toBe("tie");
  });
});
