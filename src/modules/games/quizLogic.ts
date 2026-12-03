import type { Lang, QuizQuestion, ScoreEntry } from "../../shared/contracts";
import { quizByLevel, quizQuestions } from "../../content/games";
import { gamesMessages } from "./games.messages";
import { QUIZ_POINTS_PER_CORRECT, questionsPlayedBy, type QuizMatchState, type TeamIndex } from "./quizMatch";

/**
 * Logique d'écran du défi en famille (OU-4), en fonctions pures.
 * Les règles de la partie (tours, points, gagnant) restent dans quizMatch.ts (OU-2) : on ne les réécrit pas.
 */

export const MAX_TEAM_NAME = 20;

/** Secondes restantes annoncées aux lecteurs d'écran (pas chaque seconde, pour ne pas les inonder). */
export const ANNOUNCED_SECONDS: readonly number[] = [10, 5];

/** Ordre des questions : 6 faciles, puis 6 moyennes, puis 6 difficiles. En alternance, chaque équipe en a 3 par niveau. */
export function quizOrder(): string[] {
  return [...quizByLevel("easy"), ...quizByLevel("medium"), ...quizByLevel("hard")].map((q) => q.id);
}

export function findQuestion(id: string | null): QuizQuestion | undefined {
  return id === null ? undefined : quizQuestions.find((q) => q.id === id);
}

/** Nom d'équipe nettoyé : espaces superflus retirés, 20 caractères au plus, nom par défaut si vide. */
export function cleanTeamName(raw: string, fallback: string): string {
  const name = raw.replace(/\s+/g, " ").trim().slice(0, MAX_TEAM_NAME).trim();
  return name === "" ? fallback : name;
}

/** Vrai si `name` est le nom par défaut de l'équipe dans l'une des langues (« Équipe 1 », « Team 1 »…). */
export function isDefaultTeamName(name: string, team: TeamIndex): boolean {
  const n = String(team + 1);
  return [gamesMessages.fr["quiz.teamDefault"], gamesMessages.en["quiz.teamDefault"]].some(
    (pattern) => pattern.replace("{n}", n) === name,
  );
}

/** Forme du pluriel : en français 0 et 1 sont au singulier, en anglais seulement 1. */
export function pluralKey(lang: Lang, n: number): "one" | "other" {
  if (lang === "fr") return Math.abs(n) < 2 ? "one" : "other";
  return Math.abs(n) === 1 ? "one" : "other";
}

/** Points maximum qu'une équipe peut marquer dans cette partie. */
export function maxScoreFor(state: QuizMatchState, team: TeamIndex): number {
  const count = state.questionIds.filter((_, i) => i % 2 === team).length;
  return count * QUIZ_POINTS_PER_CORRECT;
}

/** Éclat d'une lanterne, entre 0 (éteinte) et 1 (pleine lumière). */
export function lanternGlow(state: QuizMatchState, team: TeamIndex): number {
  const max = maxScoreFor(state, team);
  return max === 0 ? 0 : Math.min(1, state.scores[team] / max);
}

/** Meilleur score de la partie, comparé au record déjà enregistré (`ProgressData.quizScore`). */
export function bestQuizScore(state: QuizMatchState, previous: number): number {
  return Math.max(previous, state.scores[0], state.scores[1]);
}

/** Un score par équipe, à enregistrer avec StorageService.addScore à la fin de la partie. */
export function matchScoreEntries(
  state: QuizMatchState,
  options: { lang: Lang; durationMs: number; now: number; makeId(): string },
): [ScoreEntry, ScoreEntry] {
  const entry = (team: TeamIndex): ScoreEntry => ({
    id: options.makeId(),
    game: "quiz",
    label: state.teamNames[team],
    score: state.scores[team],
    correct: state.correctCounts[team],
    total: questionsPlayedBy(state, team),
    durationMs: options.durationMs,
    lang: options.lang,
    createdAt: options.now,
  });
  return [entry(0), entry(1)];
}
