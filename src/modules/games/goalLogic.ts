import type { Lang, ScoreEntry } from "../../shared/contracts";

/**
 * But dans le tunnel (« Fête dans le tunnel », jeux à deux), en fonctions pures (l'écran fournit le temps écoulé).
 * Règles validées par Khadije le 04/12/2026 :
 * - un terrain vu de dessus, un but à chaque bout : le but d'Or en haut (y = 0), celui de Cyan en bas (y = FIELD_H) ;
 * - chaque joueur est un disque qui tourne sur lui-même (1 tour en 1,6 s ; 2,4 s en mouvement réduit), avec une flèche ;
 * - un appui le fait foncer tout droit dans la direction de la flèche pendant 0,35 s, puis il glisse et s'arrête ;
 *   pas de nouvel appui pendant la charge ;
 * - le ballon est poussé quand un joueur le touche, rebondit sur les murs et ralentit tout seul ;
 * - but quand le ballon est entièrement entré dans le but ; tout le monde revient au centre (kickoff) ;
 * - le premier à 3 buts gagne ; au bout de 2 minutes, celui qui a le plus de buts gagne, sinon égalité.
 * Unités : le terrain mesure FIELD_W × FIELD_H ; angles en radians (0 = vers la droite, π/2 = vers le bas).
 */

export type GoalPlayer = 0 | 1;
export type Rng = () => number;

export interface GoalTuning {
  /** Durée d'un tour complet sur soi-même (ms). */
  spinMs: number;
  /** Durée de la charge (ms). */
  dashMs: number;
  /** Vitesse pendant la charge (unités de terrain par seconde). */
  dashSpeed: number;
}

export const GOAL_NORMAL: GoalTuning = { spinMs: 1600, dashMs: 350, dashSpeed: 7 };
/** Mouvement réduit (prefers-reduced-motion) : le joueur tourne plus lentement. */
export const GOAL_CALM: GoalTuning = { spinMs: 2400, dashMs: 350, dashSpeed: 7 };

export const FIELD_W = 7;
export const FIELD_H = 10;
/** Largeur de l'ouverture d'un but, et profondeur du filet derrière la ligne. */
export const GOAL_WIDTH = 2.6;
export const GOAL_DEPTH = 0.8;
export const PLAYER_R = 0.5;
export const BALL_R = 0.3;

export const GOALS_TO_WIN = 3;
export const MATCH_MS = 120_000;
/** Pas de calcul (petit : le ballon ne traverse jamais un joueur) et durée maximale prise en compte par image. */
export const STEP_MS = 8;
export const MAX_FRAME_MS = 50;

/** Freinage (par seconde, exponentiel) du ballon et d'un joueur qui glisse. */
const BALL_DRAG = 0.9;
const PLAYER_DRAG = 6;
/** Rebond du ballon sur un mur, et sur un joueur. */
const WALL_BOUNCE = 0.8;
const KICK_BOUNCE = 0.9;
const BALL_MAX_SPEED = 14;

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Striker extends Body {
  angle: number;
  /** Temps de charge restant (ms) ; 0 quand il tourne. */
  dashLeftMs: number;
}

export interface GoalScored {
  by: GoalPlayer;
  /** Temps de jeu au moment du but (ms). */
  atMs: number;
}

export type GoalResult = GoalPlayer | "tie";

export interface GoalMatch {
  tuning: GoalTuning;
  strikers: readonly [Striker, Striker];
  ball: Body;
  score: readonly [number, number];
  /** Temps de jeu écoulé (ms) : il ne compte que pendant le jeu. */
  elapsedMs: number;
  goals: readonly GoalScored[];
  /** Auteur du but qui vient d'être marqué : le jeu est figé jusqu'au coup d'envoi suivant (kickoff). */
  goalBy: GoalPlayer | null;
  result: GoalResult | null;
}

export const otherStriker = (p: GoalPlayer): GoalPlayer => (p === 0 ? 1 : 0);

/** Positions du coup d'envoi : chacun devant son but, le ballon au centre ; la flèche part d'un angle tiré au sort. */
function kickoffBodies(rng: Rng): Pick<GoalMatch, "strikers" | "ball"> {
  const striker = (y: number): Striker => ({ x: FIELD_W / 2, y, vx: 0, vy: 0, angle: rng() * 2 * Math.PI, dashLeftMs: 0 });
  return {
    strikers: [striker(FIELD_H * 0.27), striker(FIELD_H * 0.73)],
    ball: { x: FIELD_W / 2, y: FIELD_H / 2, vx: 0, vy: 0 },
  };
}

export function createGoalMatch(tuning: GoalTuning, rng: Rng = Math.random): GoalMatch {
  return { tuning, ...kickoffBodies(rng), score: [0, 0], elapsedMs: 0, goals: [], goalBy: null, result: null };
}

/** Coup d'envoi après un but : positions de départ, score et temps gardés. */
export function kickoff(match: GoalMatch, rng: Rng = Math.random): GoalMatch {
  if (match.result !== null) return match;
  return { ...match, ...kickoffBodies(rng), goalBy: null };
}

/** Un appui : le joueur fonce dans la direction de sa flèche. Ignoré pendant une charge, après un but, ou à la fin. */
export function dash(match: GoalMatch, player: GoalPlayer): GoalMatch {
  const s = match.strikers[player];
  if (match.result !== null || match.goalBy !== null || s.dashLeftMs > 0) return match;
  const next: Striker = {
    ...s,
    vx: Math.cos(s.angle) * match.tuning.dashSpeed,
    vy: Math.sin(s.angle) * match.tuning.dashSpeed,
    dashLeftMs: match.tuning.dashMs,
  };
  return { ...match, strikers: player === 0 ? [next, match.strikers[1]] : [match.strikers[0], next] };
}

/** Temps de jeu restant (ms). */
export function timeLeftMs(match: GoalMatch): number {
  return Math.max(0, MATCH_MS - match.elapsedMs);
}

/** Fait avancer le match de `dtMs` (au plus MAX_FRAME_MS), par petits pas. Rien ne bouge après un but ou à la fin. */
export function stepGoal(match: GoalMatch, dtMs: number): GoalMatch {
  if (match.result !== null || match.goalBy !== null) return match;
  let left = Math.min(Math.max(0, dtMs), MAX_FRAME_MS);
  const a: Striker = { ...match.strikers[0] };
  const b: Striker = { ...match.strikers[1] };
  const ball: Body = { ...match.ball };
  let elapsedMs = match.elapsedMs;
  while (left > 0) {
    const h = Math.min(left, STEP_MS);
    left -= h;
    elapsedMs += h;
    const s = h / 1000;
    moveStriker(a, match.tuning, h);
    moveStriker(b, match.tuning, h);
    separateStrikers(a, b);
    moveBall(ball, s);
    pushBall(ball, a);
    pushBall(ball, b);
    const scorer = bounceBall(ball);
    if (scorer !== null) {
      const score: [number, number] = [match.score[0], match.score[1]];
      score[scorer] += 1;
      const goals = [...match.goals, { by: scorer, atMs: elapsedMs }];
      const result: GoalResult | null = score[scorer] >= GOALS_TO_WIN ? scorer : null;
      return { ...match, strikers: [a, b], ball, score, elapsedMs, goals, goalBy: scorer, result };
    }
    if (elapsedMs >= MATCH_MS) {
      const result = timeUpResult(match.score);
      return { ...match, strikers: [a, b], ball, elapsedMs: MATCH_MS, result };
    }
  }
  return { ...match, strikers: [a, b], ball, elapsedMs };
}

function timeUpResult(score: readonly [number, number]): GoalResult {
  if (score[0] === score[1]) return "tie";
  return score[0] > score[1] ? 0 : 1;
}

function moveStriker(p: Striker, tuning: GoalTuning, h: number): void {
  const s = h / 1000;
  if (p.dashLeftMs > 0) {
    p.dashLeftMs = Math.max(0, p.dashLeftMs - h);
  } else {
    p.angle = (p.angle + (2 * Math.PI * h) / tuning.spinMs) % (2 * Math.PI);
    const k = Math.exp(-PLAYER_DRAG * s);
    p.vx *= k;
    p.vy *= k;
  }
  p.x += p.vx * s;
  p.y += p.vy * s;
  keepInField(p);
}

/** Un joueur reste sur le terrain (il n'entre pas dans les buts). */
function keepInField(p: Body): void {
  if (p.x < PLAYER_R) [p.x, p.vx] = [PLAYER_R, 0];
  if (p.x > FIELD_W - PLAYER_R) [p.x, p.vx] = [FIELD_W - PLAYER_R, 0];
  if (p.y < PLAYER_R) [p.y, p.vy] = [PLAYER_R, 0];
  if (p.y > FIELD_H - PLAYER_R) [p.y, p.vy] = [FIELD_H - PLAYER_R, 0];
}

/** Deux joueurs qui se touchent se repoussent (même masse, choc élastique). */
function separateStrikers(a: Striker, b: Striker): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d >= 2 * PLAYER_R) return;
  const [nx, ny] = d > 0 ? [dx / d, dy / d] : [0, 1];
  const overlap = (2 * PLAYER_R - d) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    a.vx += vn * nx;
    a.vy += vn * ny;
    b.vx -= vn * nx;
    b.vy -= vn * ny;
  }
  keepInField(a);
  keepInField(b);
}

function moveBall(ball: Body, s: number): void {
  const k = Math.exp(-BALL_DRAG * s);
  ball.vx *= k;
  ball.vy *= k;
  ball.x += ball.vx * s;
  ball.y += ball.vy * s;
}

/** Un joueur qui touche le ballon le pousse (le joueur est bien plus lourd que le ballon). */
function pushBall(ball: Body, p: Striker): void {
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const d = Math.hypot(dx, dy);
  const min = PLAYER_R + BALL_R;
  if (d >= min) return;
  const [nx, ny] = d > 0 ? [dx / d, dy / d] : [0, 1];
  ball.x = p.x + nx * min;
  ball.y = p.y + ny * min;
  const rv = (ball.vx - p.vx) * nx + (ball.vy - p.vy) * ny;
  if (rv < 0) {
    ball.vx -= (1 + KICK_BOUNCE) * rv * nx;
    ball.vy -= (1 + KICK_BOUNCE) * rv * ny;
  }
  const v = Math.hypot(ball.vx, ball.vy);
  if (v > BALL_MAX_SPEED) {
    ball.vx *= BALL_MAX_SPEED / v;
    ball.vy *= BALL_MAX_SPEED / v;
  }
}

/** Murs et buts. Renvoie l'auteur du but si le ballon est entièrement entré dans un but, sinon null. */
function bounceBall(ball: Body): GoalPlayer | null {
  const mouthMin = (FIELD_W - GOAL_WIDTH) / 2 + BALL_R;
  const mouthMax = (FIELD_W + GOAL_WIDTH) / 2 - BALL_R;
  const inMouth = ball.x >= mouthMin && ball.x <= mouthMax;

  if (ball.y < 0 || ball.y > FIELD_H) {
    // Dans un but (passé la ligne) : les poteaux et le fond du filet renvoient le ballon.
    if (ball.x < mouthMin) [ball.x, ball.vx] = [mouthMin, Math.abs(ball.vx) * WALL_BOUNCE];
    if (ball.x > mouthMax) [ball.x, ball.vx] = [mouthMax, -Math.abs(ball.vx) * WALL_BOUNCE];
    if (ball.y < -GOAL_DEPTH + BALL_R) [ball.y, ball.vy] = [-GOAL_DEPTH + BALL_R, Math.abs(ball.vy) * WALL_BOUNCE];
    if (ball.y > FIELD_H + GOAL_DEPTH - BALL_R) {
      [ball.y, ball.vy] = [FIELD_H + GOAL_DEPTH - BALL_R, -Math.abs(ball.vy) * WALL_BOUNCE];
    }
    // But d'Or (en haut) : Cyan marque. But de Cyan (en bas) : Or marque.
    if (ball.y + BALL_R < 0) return 1;
    if (ball.y - BALL_R > FIELD_H) return 0;
    return null;
  }

  // Sur le terrain : murs de côté, et lignes de fond hors de la bouche des buts.
  if (ball.x < BALL_R) [ball.x, ball.vx] = [BALL_R, Math.abs(ball.vx) * WALL_BOUNCE];
  if (ball.x > FIELD_W - BALL_R) [ball.x, ball.vx] = [FIELD_W - BALL_R, -Math.abs(ball.vx) * WALL_BOUNCE];
  if (!inMouth && ball.y < BALL_R) [ball.y, ball.vy] = [BALL_R, Math.abs(ball.vy) * WALL_BOUNCE];
  if (!inMouth && ball.y > FIELD_H - BALL_R) [ball.y, ball.vy] = [FIELD_H - BALL_R, -Math.abs(ball.vy) * WALL_BOUNCE];
  return null;
}

/* ---------- Scores ---------- */

export interface GoalScoreMeta {
  /** Libellé de chaque joueur, déjà traduit (ex. « But dans le tunnel · Or »). */
  labels: readonly [string, string];
  durationMs: number;
  lang: Lang;
  createdAt: number;
  newId(): string;
}

const BOTH: readonly GoalPlayer[] = [0, 1];

/** Un score par joueur (ses buts, sur le total des buts du match), seulement quand le match est fini. */
export function goalScoreEntries(match: GoalMatch, meta: GoalScoreMeta): ScoreEntry[] {
  if (match.result === null) return [];
  const total = match.score[0] + match.score[1];
  return BOTH.map((p) => ({
    id: meta.newId(),
    game: "party",
    label: meta.labels[p],
    score: match.score[p],
    correct: match.score[p],
    total,
    durationMs: meta.durationMs,
    lang: meta.lang,
    createdAt: meta.createdAt,
  }));
}
