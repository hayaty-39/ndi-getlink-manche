import type { MuseumObject } from "../../shared/contracts";
import { museumObjects } from "../../content/museum";

/**
 * Lampe torche (ME-7), en fonctions pures (l'écran fournit `now` et la position de la lampe).
 * Une réserve du musée plongée dans le noir ; la lampe éclaire un cercle ; il faut retrouver une relique.
 * Coordonnées normalisées dans une scène carrée : x et y entre 0 et 1.
 *
 * Aucune donnée inventée : les objets sont les reliques de content/museum.ts (titre, année, source).
 * Les reliques à trouver sont des faits réels ; les projections (après 2026) ne servent que de leurres,
 * et l'écran les affiche avec l'étiquette « Projection fictive ».
 */

export const TORCH_LEVELS = 5;
export const LEVEL_TIME_MS = 30_000;
/** Taille de la lampe (rayon) par niveau : elle rétrécit, la réserve se remplit. */
export const LAMP_RADIUS = [0.24, 0.21, 0.18, 0.16, 0.14] as const;
export const ITEMS_PER_LEVEL = [4, 5, 6, 7, 8] as const;
/** L'indice élargit la lampe jusqu'à la fin du niveau. */
export const HINT_FACTOR = 1.6;
/** Mouvement réduit : lampe plus large (et fixe, côté écran). */
export const REDUCED_MOTION_FACTOR = 1.35;
/** Rayon de prise d'un objet (sa moitié de taille, en coordonnées de scène). */
export const ITEM_HIT_RADIUS = 0.07;
/** Pas de déplacement de la lampe au clavier. */
export const KEY_STEP = 0.05;

export type Rng = () => number;

export interface Point {
  x: number;
  y: number;
}

export interface PlacedItem extends Point {
  object: MuseumObject;
}

export interface TorchLevel {
  target: MuseumObject;
  items: readonly PlacedItem[];
  radius: number;
}

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

/** Reliques qui peuvent être cherchées : faits réels, sourcés, jusqu'en 2026. */
export function findableObjects(objects: readonly MuseumObject[] = museumObjects): MuseumObject[] {
  return objects.filter((o) => !o.isProjection && o.year <= 2026 && o.source !== null);
}

/** Emplacements des étagères : 4 colonnes × 3 rangées, centres en coordonnées de scène. */
export const SHELF_SLOTS: readonly Point[] = [0.2, 0.5, 0.8].flatMap((y) =>
  [0.14, 0.38, 0.62, 0.86].map((x) => ({ x, y })),
);

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Construit les 5 niveaux : une relique réelle différente à trouver, des leurres, placés sur les étagères. */
export function buildLevels(
  rng: Rng = Math.random,
  objects: readonly MuseumObject[] = museumObjects,
): TorchLevel[] {
  const targets = shuffle(findableObjects(objects), rng).slice(0, TORCH_LEVELS);
  return targets.map((target, level) => {
    const count: number = ITEMS_PER_LEVEL[level] ?? 8;
    const decoys = shuffle(
      objects.filter((o) => o.id !== target.id),
      rng,
    ).slice(0, Math.max(0, count - 1));
    const slots = shuffle(SHELF_SLOTS, rng);
    // Un léger décalage dans chaque case pour que la réserve n'ait pas l'air d'une grille.
    const items = shuffle([target, ...decoys], rng).map((object, i) => {
      const slot = slots[i] ?? { x: 0.5, y: 0.5 };
      return {
        object,
        x: clamp01(slot.x + (rng() - 0.5) * 0.08),
        y: clamp01(slot.y + (rng() - 0.5) * 0.08),
      };
    });
    const radius: number = LAMP_RADIUS[level] ?? 0.14;
    return { target, items, radius };
  });
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Rayon effectif de la lampe : élargi par l'indice et par le mouvement réduit. */
export function lampRadius(level: TorchLevel, hintUsed: boolean, reducedMotion: boolean): number {
  return level.radius * (hintUsed ? HINT_FACTOR : 1) * (reducedMotion ? REDUCED_MOTION_FACTOR : 1);
}

/** Un objet est éclairé si son centre est dans le cercle de la lampe. */
export function isLit(item: Point, lamp: Point, radius: number): boolean {
  return distance(item, lamp) <= radius;
}

/** L'objet éclairé le plus proche du centre de la lampe (choix au clavier, touche Entrée). */
export function itemUnderLamp(level: TorchLevel, lamp: Point, radius: number): PlacedItem | null {
  let best: PlacedItem | null = null;
  for (const item of level.items) {
    if (!isLit(item, lamp, radius)) continue;
    if (!best || distance(item, lamp) < distance(best, lamp)) best = item;
  }
  return best;
}

/** Déplace la lampe au clavier (flèches), sans sortir de la scène. */
export function moveLamp(lamp: Point, dx: -1 | 0 | 1, dy: -1 | 0 | 1, step: number = KEY_STEP): Point {
  return { x: clamp01(lamp.x + dx * step), y: clamp01(lamp.y + dy * step) };
}

/** Étoiles d'un niveau : 3 en 10 s ou moins, 2 en 20 s, 1 ensuite ; l'indice plafonne à 2 ; 0 si pas trouvé. */
export function starsFor(found: boolean, elapsedMs: number, hintUsed: boolean): 0 | 1 | 2 | 3 {
  if (!found || elapsedMs > LEVEL_TIME_MS) return 0;
  const base: 1 | 2 | 3 = elapsedMs <= 10_000 ? 3 : elapsedMs <= 20_000 ? 2 : 1;
  return hintUsed && base === 3 ? 2 : base;
}

/* ---------------- Partie ---------------- */

export interface LevelResult {
  targetId: string;
  found: boolean;
  stars: 0 | 1 | 2 | 3;
  elapsedMs: number;
  hintUsed: boolean;
}

export interface TorchState {
  levels: readonly TorchLevel[];
  level: number; // index du niveau en cours ; === levels.length quand c'est fini
  phase: "searching" | "levelEnd" | "finished";
  levelStartedAt: number;
  hintUsed: boolean;
  /** Derniers objets choisis par erreur (pour afficher « Ce n'est pas ça : … »). */
  wrongPicks: readonly string[];
  results: readonly LevelResult[];
}

export function createTorchGame(levels: readonly TorchLevel[], now: number): TorchState {
  return {
    levels,
    level: 0,
    phase: levels.length === 0 ? "finished" : "searching",
    levelStartedAt: now,
    hintUsed: false,
    wrongPicks: [],
    results: [],
  };
}

export function currentLevel(state: TorchState): TorchLevel | null {
  return state.levels[state.level] ?? null;
}

export function levelMsLeft(state: TorchState, now: number): number {
  return Math.max(0, LEVEL_TIME_MS - (now - state.levelStartedAt));
}

function endLevel(state: TorchState, found: boolean, now: number): TorchState {
  const level = currentLevel(state);
  if (!level) return state;
  const elapsedMs = Math.min(LEVEL_TIME_MS, now - state.levelStartedAt);
  const result: LevelResult = {
    targetId: level.target.id,
    found,
    stars: starsFor(found, elapsedMs, state.hintUsed),
    elapsedMs,
    hintUsed: state.hintUsed,
  };
  return { ...state, phase: "levelEnd", results: [...state.results, result] };
}

/**
 * Le joueur choisit un objet. Il doit être éclairé (on ne choisit pas dans le noir).
 * Bon objet : niveau gagné. Mauvais objet : il est nommé à l'écran, la recherche continue.
 */
export function pick(state: TorchState, itemId: string, lamp: Point, radius: number, now: number): TorchState {
  const level = currentLevel(state);
  if (state.phase !== "searching" || !level) return state;
  if (levelMsLeft(state, now) === 0) return endLevel(state, false, now);
  const item = level.items.find((i) => i.object.id === itemId);
  if (!item || !isLit(item, lamp, radius)) return state;
  if (item.object.id === level.target.id) return endLevel(state, true, now);
  return state.wrongPicks.includes(itemId) ? state : { ...state, wrongPicks: [...state.wrongPicks, itemId] };
}

export function applyHint(state: TorchState): TorchState {
  if (state.phase !== "searching" || state.hintUsed) return state;
  return { ...state, hintUsed: true };
}

/** Temps écoulé : le niveau se termine sans étoile. */
export function expireLevel(state: TorchState, now: number): TorchState {
  if (state.phase !== "searching" || levelMsLeft(state, now) > 0) return state;
  return endLevel(state, false, now);
}

export function nextLevel(state: TorchState, now: number): TorchState {
  if (state.phase !== "levelEnd") return state;
  const level = state.level + 1;
  if (level >= state.levels.length) return { ...state, level, phase: "finished" };
  return { ...state, level, phase: "searching", levelStartedAt: now, hintUsed: false, wrongPicks: [] };
}

export function totalStars(state: TorchState): number {
  return state.results.reduce((sum, r) => sum + r.stars, 0);
}

export function foundCount(state: TorchState): number {
  return state.results.filter((r) => r.found).length;
}
