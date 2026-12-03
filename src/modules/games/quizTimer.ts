import { QUIZ_TIME_LIMIT_MS } from "../../content/games";

/**
 * Chrono du quiz (20 s par question), en fonctions pures : l'écran (OU-4) fournit
 * `startedAt` et `now` (Date.now()), ce qui rend le calcul testable sans minuterie.
 */

/** Temps restant en ms, entre 0 et `limitMs`. */
export function remainingMs(startedAt: number, now: number, limitMs: number = QUIZ_TIME_LIMIT_MS): number {
  const left = limitMs - (now - startedAt);
  return Math.min(limitMs, Math.max(0, left));
}

/** Vrai quand le temps est écoulé. */
export function isTimeUp(startedAt: number, now: number, limitMs: number = QUIZ_TIME_LIMIT_MS): boolean {
  return remainingMs(startedAt, now, limitMs) === 0;
}

/** Secondes à afficher (arrondi supérieur : « 20 » au départ, « 1 » jusqu'à la dernière ms). */
export function secondsLeft(startedAt: number, now: number, limitMs: number = QUIZ_TIME_LIMIT_MS): number {
  return Math.ceil(remainingMs(startedAt, now, limitMs) / 1000);
}
