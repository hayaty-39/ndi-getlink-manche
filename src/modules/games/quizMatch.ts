import type { QuizQuestion } from "../../shared/contracts";
import { QUIZ_TIME_LIMIT_MS } from "../../content/games";

/**
 * Partie de quiz famille : 2 équipes sur un seul appareil (PRD §5).
 * État immuable : chaque fonction renvoie un nouvel état, sans effet de bord.
 *
 * Règles :
 * - les équipes jouent à tour de rôle : la question i revient à l'équipe i % 2 ;
 * - une bonne réponse dans les 20 s rapporte QUIZ_POINTS_PER_CORRECT ;
 * - pas de réponse (`null`), mauvaise réponse ou temps dépassé : 0 point.
 */

export type TeamIndex = 0 | 1;

export const QUIZ_POINTS_PER_CORRECT = 1;

export interface QuizAnswer {
  questionId: string;
  team: TeamIndex;
  choiceIndex: number | null;   // null = temps écoulé sans réponse
  correct: boolean;
  elapsedMs: number;
}

export interface QuizMatchState {
  teamNames: readonly [string, string];
  questionIds: readonly string[];
  index: number;                 // question en cours ; === questionIds.length quand c'est fini
  answers: readonly QuizAnswer[];
  scores: readonly [number, number];
  correctCounts: readonly [number, number];
}

export function createQuizMatch(teamNames: readonly [string, string], questionIds: readonly string[]): QuizMatchState {
  return {
    teamNames,
    questionIds,
    index: 0,
    answers: [],
    scores: [0, 0],
    correctCounts: [0, 0],
  };
}

export function isFinished(state: QuizMatchState): boolean {
  return state.index >= state.questionIds.length;
}

export function currentTeam(state: QuizMatchState): TeamIndex {
  return state.index % 2 === 0 ? 0 : 1;
}

export function currentQuestionId(state: QuizMatchState): string | null {
  return state.questionIds[state.index] ?? null;
}

/**
 * Enregistre la réponse de l'équipe dont c'est le tour et passe à la question suivante.
 * Renvoie l'état inchangé si la partie est finie ou si `question` n'est pas la question en cours.
 */
export function answerQuestion(
  state: QuizMatchState,
  question: QuizQuestion,
  choiceIndex: number | null,
  elapsedMs: number,
): QuizMatchState {
  if (isFinished(state) || question.id !== currentQuestionId(state)) return state;

  const team = currentTeam(state);
  const inTime = elapsedMs <= QUIZ_TIME_LIMIT_MS;
  const correct = inTime && choiceIndex === question.correctIndex;
  const points = correct ? QUIZ_POINTS_PER_CORRECT : 0;

  const scores: [number, number] = [state.scores[0], state.scores[1]];
  const correctCounts: [number, number] = [state.correctCounts[0], state.correctCounts[1]];
  scores[team] += points;
  if (correct) correctCounts[team] += 1;

  return {
    ...state,
    index: state.index + 1,
    answers: [...state.answers, { questionId: question.id, team, choiceIndex, correct, elapsedMs }],
    scores,
    correctCounts,
  };
}

/** Gagnant d'une partie terminée : 0, 1 ou "tie" ; null tant que la partie n'est pas finie. */
export function winner(state: QuizMatchState): TeamIndex | "tie" | null {
  if (!isFinished(state)) return null;
  const [a, b] = state.scores;
  if (a === b) return "tie";
  return a > b ? 0 : 1;
}

/** Nombre de questions jouées par une équipe (utile pour `ScoreEntry.total`). */
export function questionsPlayedBy(state: QuizMatchState, team: TeamIndex): number {
  return state.answers.filter((a) => a.team === team).length;
}
