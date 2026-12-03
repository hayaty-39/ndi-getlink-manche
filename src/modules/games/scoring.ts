import { HINT_PENALTY, RIDDLE_BASE_POINTS, RIDDLE_MIN_POINTS } from "../../content/games";

/**
 * Points d'une énigme résolue (PRD §5) : 100 de base, −20 par indice utilisé, minimum 20.
 * Une valeur négative, décimale ou non finie de `hintsUsed` est ramenée à un entier ≥ 0.
 */
export function riddlePoints(hintsUsed: number): number {
  const hints = Number.isFinite(hintsUsed) ? Math.max(0, Math.floor(hintsUsed)) : 0;
  return Math.max(RIDDLE_MIN_POINTS, RIDDLE_BASE_POINTS - HINT_PENALTY * hints);
}

/**
 * Total de la chasse au trésor : somme des points des énigmes résolues uniquement.
 * `hintsUsed` a la forme de `ProgressData.hintsUsed` (riddleId → nb d'indices).
 * Un id résolu en double n'est compté qu'une fois.
 */
export function treasureTotal(solvedRiddles: readonly string[], hintsUsed: Readonly<Record<string, number>>): number {
  return [...new Set(solvedRiddles)].reduce((sum, id) => sum + riddlePoints(hintsUsed[id] ?? 0), 0);
}
