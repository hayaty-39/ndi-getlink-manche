import type { Lang, ScoreEntry } from "../../shared/contracts";

/**
 * Course sous la Manche (« Fête dans le tunnel », jeux à deux), en fonctions pures (l'écran fournit le temps écoulé).
 * Chaque joueur a une capsule de lumière dans son couloir du tunnel. Un appui la fait passer du sol au plafond
 * (ou l'inverse) : elle vole un court instant, puis roule sur l'autre paroi. Une capsule qui roule sur un trou tombe.
 * Les deux couloirs ont le même parcours et la même vitesse, qui augmente : le dernier encore en course gagne
 * la manche ; deux manches gagnées remportent la course.
 * Le parcours est toujours faisable : entre deux trous qui obligent à changer de paroi, il reste au moins
 * FLIP_WINDOW_S secondes pour le faire (vérifié par un test qui joue des parcours entiers).
 */

export type RacePlayer = 0 | 1;
export type Surface = "floor" | "ceiling";
export type Rng = () => number;

/** Un trou dans une paroi, de `start` à `end` (en mètres depuis le départ). Parcours triés par `start`. */
export interface Gap {
  start: number;
  end: number;
  surface: Surface;
}

export interface RaceTuning {
  /** Vitesse au départ, en mètres par seconde. */
  startSpeed: number;
  maxSpeed: number;
  /** Gain de vitesse, en mètres par seconde, chaque seconde. */
  accel: number;
  /** Durée du passage d'une paroi à l'autre : pendant ce vol, la capsule ne peut pas tomber. */
  flightMs: number;
}

/** Réglage normal. */
export const RACE_NORMAL: RaceTuning = { startSpeed: 6, maxSpeed: 13, accel: 0.2, flightMs: 220 };
/** Mouvement réduit (prefers-reduced-motion) : la même course, plus lente. */
export const RACE_CALM: RaceTuning = { startSpeed: 4.2, maxSpeed: 9, accel: 0.14, flightMs: 220 };

/** Ce que montre un couloir : un peu derrière la capsule, beaucoup devant. */
export const VIEW_BEHIND_M = 2;
export const VIEW_AHEAD_M = 10;
export const VIEW_M = VIEW_BEHIND_M + VIEW_AHEAD_M;

/** Au-delà, personne n'est tombé : manche nulle. */
export const ROUND_LIMIT_MS = 90_000;
/** Pas de calcul (précision) et durée maximale prise en compte par image (onglet caché, téléphone lent). */
export const STEP_MS = 16;
export const MAX_FRAME_MS = 50;
export const RACE_WINS_NEEDED = 2;
/** Garde-fou si les manches nulles s'enchaînent. */
export const RACE_MAX_ROUNDS = 5;

/** Temps minimal pour changer de paroi entre deux trous qui l'exigent. */
export const FLIP_WINDOW_S = 0.5;
/** Élan avant le premier trou. */
const RUN_UP_S = 2.2;
/** Longueur d'un trou, en secondes de course. */
const GAP_MIN_S = 0.28;
const GAP_MAX_S = 0.55;
/** Espace en plus quand il faut changer de paroi, et espace quand le trou suivant est sur la même paroi. */
const SWITCH_EXTRA_S = 0.6;
const SAME_MIN_S = 0.15;
const SAME_EXTRA_S = 0.5;
/** Chance que le trou suivant oblige à changer de paroi. */
const SWITCH_CHANCE = 0.6;

export const otherSurface = (s: Surface): Surface => (s === "floor" ? "ceiling" : "floor");
export const otherRacer = (p: RacePlayer): RacePlayer => (p === 0 ? 1 : 0);

/** Vitesse après `elapsedMs` de course. */
export function speedAt(elapsedMs: number, tuning: RaceTuning): number {
  return Math.min(tuning.maxSpeed, tuning.startSpeed + (tuning.accel * Math.max(0, elapsedMs)) / 1000);
}

/** Vitesse quand la capsule arrive à `distance` (même accélération : v² = v0² + 2·a·d). */
export function speedAtDistance(distance: number, tuning: RaceTuning): number {
  return Math.min(tuning.maxSpeed, Math.sqrt(tuning.startSpeed ** 2 + 2 * tuning.accel * Math.max(0, distance)));
}

/** Longueur du parcours : assez pour tenir jusqu'à la limite de temps, à la vitesse maximale. */
export function courseLength(tuning: RaceTuning): number {
  return tuning.maxSpeed * (ROUND_LIMIT_MS / 1000) + VIEW_AHEAD_M * 2;
}

/**
 * Tire un parcours : des trous au sol ou au plafond, jamais l'un sur l'autre. Le premier est au sol (la capsule
 * part du sol). Les espaces sont calculés en temps de course, donc ils s'allongent avec la vitesse.
 */
export function createCourse(tuning: RaceTuning, rng: Rng = Math.random): Gap[] {
  const gaps: Gap[] = [];
  const flightS = tuning.flightMs / 1000;
  const end = courseLength(tuning);
  let cursor = tuning.startSpeed * RUN_UP_S;
  let previous: Surface | null = null;
  while (cursor < end) {
    const v = speedAtDistance(cursor, tuning);
    let surface: Surface = "floor";
    if (previous !== null) {
      const mustFlip = rng() < SWITCH_CHANCE;
      surface = mustFlip ? otherSurface(previous) : previous;
      const min = mustFlip ? Math.max(0, FLIP_WINDOW_S - flightS) : SAME_MIN_S;
      const extra = mustFlip ? SWITCH_EXTRA_S : SAME_EXTRA_S;
      cursor += v * (min + rng() * extra);
    }
    const length = v * (GAP_MIN_S + rng() * (GAP_MAX_S - GAP_MIN_S));
    gaps.push({ start: cursor, end: cursor + length, surface });
    cursor += length;
    previous = surface;
  }
  return gaps;
}

export interface Runner {
  /** Paroi où la capsule roule, ou vers laquelle elle vole. */
  surface: Surface;
  /** Temps de vol restant (ms) ; 0 quand elle roule. */
  flightLeftMs: number;
  /** Distance où elle est tombée ; null tant qu'elle est en course. */
  fellAt: number | null;
}

/** Gagnant de la manche, ou "tie" (chute au même endroit, ou personne n'est tombé avant la limite). */
export type RoundResult = RacePlayer | "tie";

export interface RaceRound {
  course: readonly Gap[];
  tuning: RaceTuning;
  /** Distance parcourue (la même pour les deux capsules). */
  distance: number;
  elapsedMs: number;
  runners: readonly [Runner, Runner];
  result: RoundResult | null;
}

const START: Runner = { surface: "floor", flightLeftMs: 0, fellAt: null };

export function createRound(course: readonly Gap[], tuning: RaceTuning): RaceRound {
  return { course, tuning, distance: 0, elapsedMs: 0, runners: [START, START], result: null };
}

/** Un appui : la capsule part vers l'autre paroi. Ignoré pendant un vol, après une chute ou une fois la manche finie. */
export function flipRunner(round: RaceRound, player: RacePlayer): RaceRound {
  const runner = round.runners[player];
  if (round.result !== null || runner.fellAt !== null || runner.flightLeftMs > 0) return round;
  const next: Runner = { surface: otherSurface(runner.surface), flightLeftMs: round.tuning.flightMs, fellAt: null };
  return { ...round, runners: player === 0 ? [next, round.runners[1]] : [round.runners[0], next] };
}

/** Premier point de [from, to] où la paroi `surface` a un trou, ou null. */
export function fallPoint(course: readonly Gap[], surface: Surface, from: number, to: number): number | null {
  for (const gap of course) {
    if (gap.start > to) break;
    if (gap.surface !== surface || gap.end <= from) continue;
    return Math.max(from, gap.start);
  }
  return null;
}

/** Fait avancer la manche de `dtMs` (au plus MAX_FRAME_MS), par petits pas pour ne sauter aucun trou. */
export function stepRound(round: RaceRound, dtMs: number): RaceRound {
  if (round.result !== null) return round;
  let left = Math.min(Math.max(0, dtMs), MAX_FRAME_MS);
  let { distance, elapsedMs, runners } = round;
  while (left > 0) {
    const h = Math.min(left, STEP_MS);
    left -= h;
    const v = speedAt(elapsedMs, round.tuning);
    const from = distance;
    const to = distance + (v * h) / 1000;
    runners = [advance(runners[0], round.course, from, to, h, v), advance(runners[1], round.course, from, to, h, v)];
    distance = to;
    elapsedMs += h;
    const result = roundResult(runners) ?? (elapsedMs >= ROUND_LIMIT_MS ? "tie" : null);
    if (result !== null) return { ...round, distance, elapsedMs, runners, result };
  }
  return { ...round, distance, elapsedMs, runners };
}

function advance(runner: Runner, course: readonly Gap[], from: number, to: number, h: number, v: number): Runner {
  if (runner.fellAt !== null) return runner;
  if (runner.flightLeftMs > h) return { ...runner, flightLeftMs: runner.flightLeftMs - h };
  // Elle roule (ou se pose pendant ce pas) : on vérifie toute la paroi parcourue depuis le point de contact.
  const contact = from + (v * runner.flightLeftMs) / 1000;
  return { surface: runner.surface, flightLeftMs: 0, fellAt: fallPoint(course, runner.surface, contact, to) };
}

function roundResult(runners: readonly [Runner, Runner]): RoundResult | null {
  const [a, b] = runners;
  if (a.fellAt === null && b.fellAt === null) return null;
  if (a.fellAt === null) return 0;
  if (b.fellAt === null) return 1;
  if (a.fellAt === b.fellAt) return "tie";
  return a.fellAt > b.fellAt ? 0 : 1;
}

/* ---------- Pour dessiner ---------- */

/** Hauteur de la capsule dans son couloir : 0 au sol, 1 au plafond, entre les deux pendant le vol. */
export function capsuleLift(runner: Runner, tuning: RaceTuning): number {
  const target = runner.surface === "ceiling" ? 1 : 0;
  if (runner.flightLeftMs <= 0) return target;
  const p = 1 - runner.flightLeftMs / tuning.flightMs;
  const eased = p * p * (3 - 2 * p);
  return target === 1 ? eased : 1 - eased;
}

/** Morceaux de paroi pleine entre `from` et `to` (les trous sont ce qui manque). */
export function solidSegments(course: readonly Gap[], surface: Surface, from: number, to: number): [number, number][] {
  const out: [number, number][] = [];
  let cursor = from;
  for (const gap of course) {
    if (gap.start >= to) break;
    if (gap.surface !== surface || gap.end <= cursor) continue;
    if (gap.start > cursor) out.push([cursor, gap.start]);
    cursor = Math.max(cursor, gap.end);
  }
  if (cursor < to) out.push([cursor, to]);
  return out;
}

/* ---------- La course : au meilleur des manches ---------- */

export interface RoundRecord {
  result: RoundResult;
  /** Distance où la manche s'est terminée, en mètres entiers. */
  distance: number;
}

export interface RaceMatch {
  rounds: readonly RoundRecord[];
}

export const createMatch = (): RaceMatch => ({ rounds: [] });

/** Ajoute une manche terminée (une manche en cours ne change rien). */
export function addRound(match: RaceMatch, round: RaceRound): RaceMatch {
  if (round.result === null) return match;
  return { rounds: [...match.rounds, { result: round.result, distance: Math.round(round.distance) }] };
}

export function raceWins(match: RaceMatch): [number, number] {
  const count = (p: RacePlayer) => match.rounds.filter((r) => r.result === p).length;
  return [count(0), count(1)];
}

/** Vainqueur de la course, "tie" après RACE_MAX_ROUNDS manches à égalité, ou null si elle continue. */
export function matchWinner(match: RaceMatch): RacePlayer | "tie" | null {
  const [a, b] = raceWins(match);
  if (a >= RACE_WINS_NEEDED) return 0;
  if (b >= RACE_WINS_NEEDED) return 1;
  if (match.rounds.length < RACE_MAX_ROUNDS) return null;
  return a === b ? "tie" : a > b ? 0 : 1;
}

export interface RaceScoreMeta {
  /** Libellé de chaque joueur, déjà traduit (ex. « Course sous la Manche · Or »). */
  labels: readonly [string, string];
  durationMs: number;
  lang: Lang;
  createdAt: number;
  newId(): string;
}

const BOTH: readonly RacePlayer[] = [0, 1];

/** Un score par joueur (manches gagnées sur manches jouées), seulement quand la course est finie. */
export function raceScoreEntries(match: RaceMatch, meta: RaceScoreMeta): ScoreEntry[] {
  if (matchWinner(match) === null) return [];
  const wins = raceWins(match);
  return BOTH.map((p) => ({
    id: meta.newId(),
    game: "party",
    label: meta.labels[p],
    score: wins[p],
    correct: wins[p],
    total: match.rounds.length,
    durationMs: meta.durationMs,
    lang: meta.lang,
    createdAt: meta.createdAt,
  }));
}
