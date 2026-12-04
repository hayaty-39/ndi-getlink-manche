import type { Lang, MuseumObject, ScoreEntry } from "../../shared/contracts";
import { museumObjects } from "../../content/museum";

/**
 * Mémoire du musée (« Fête dans le tunnel », jeux à deux), en fonctions pures (l'écran fournit `now`).
 * Une grille de cartes retournées : chaque relique du musée y est deux fois. Chacun son tour, un joueur
 * retourne deux cartes. Paire trouvée : 1 point et il rejoue. Sinon les cartes restent visibles un instant,
 * puis se retournent et c'est à l'autre joueur.
 *
 * Aucune donnée inventée : les cartes sont les reliques de content/museum.ts (titre, année, source) ;
 * les projections (après 2026) sont affichées avec l'étiquette « Projection fictive ».
 */

export type MemoryPlayer = 0 | 1;
export type Rng = () => number;

/** 8 paires : une grille de 4 × 4. */
export const MEMORY_PAIRS = 8;
/** Durée pendant laquelle deux cartes différentes restent visibles avant de se retourner. */
export const MISMATCH_MS = 1_100;

export interface MemoryCard {
  /** Identifiant unique de la carte (deux cartes par relique). */
  key: string;
  object: MuseumObject;
}

export interface FoundPair {
  objectId: string;
  by: MemoryPlayer;
}

export interface MemoryState {
  cards: readonly MemoryCard[];
  /** Qui a trouvé chaque carte (null tant qu'elle n'est pas appariée). */
  owner: readonly (MemoryPlayer | null)[];
  /** Cartes retournées pendant le tour en cours (0, 1 ou 2 indices). */
  flipped: readonly number[];
  turn: MemoryPlayer;
  scores: readonly [number, number];
  phase: "playing" | "mismatch" | "finished";
  /** Moment où deux cartes différentes se retournent (phase "mismatch"). */
  hideAt: number | null;
  /** Paires trouvées, dans l'ordre (pour le récapitulatif et les annonces). */
  found: readonly FoundPair[];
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

/**
 * Reliques utilisables : toutes celles du musée qui ont une image locale (faits réels et projections étiquetées).
 * Deux reliques différentes ne doivent jamais avoir le même dessin : la deuxième est écartée.
 */
export function memoryObjects(objects: readonly MuseumObject[] = museumObjects): MuseumObject[] {
  const seen = new Set<string>();
  const images = new Set<string>();
  return objects.filter((o) => {
    if (!o.imageSrc || seen.has(o.id) || images.has(o.imageSrc)) return false;
    seen.add(o.id);
    images.add(o.imageSrc);
    // Un fait réel doit avoir sa source ; une projection doit être marquée comme telle.
    return o.isProjection ? true : o.source !== null && o.year <= 2026;
  });
}

/** Tire `pairs` reliques différentes, met chacune deux fois, et mélange. */
export function createMemoryDeck(
  rng: Rng = Math.random,
  objects: readonly MuseumObject[] = museumObjects,
  pairs: number = MEMORY_PAIRS,
): MemoryCard[] {
  const picked = shuffle(memoryObjects(objects), rng).slice(0, pairs);
  const cards = picked.flatMap((object) => [
    { key: `${object.id}:a`, object },
    { key: `${object.id}:b`, object },
  ]);
  return shuffle(cards, rng);
}

export function createMemoryGame(cards: readonly MemoryCard[], first: MemoryPlayer = 0): MemoryState {
  return {
    cards,
    owner: cards.map(() => null),
    flipped: [],
    turn: first,
    scores: [0, 0],
    phase: cards.length === 0 ? "finished" : "playing",
    hideAt: null,
    found: [],
  };
}

export const otherPlayer = (p: MemoryPlayer): MemoryPlayer => (p === 0 ? 1 : 0);
const BOTH: readonly MemoryPlayer[] = [0, 1];

/** Fin de l'instant « deux cartes différentes visibles » : elles se retournent et l'autre joueur joue. */
export function settle(state: MemoryState, now: number): MemoryState {
  if (state.phase !== "mismatch" || state.hideAt === null || now < state.hideAt) return state;
  return { ...state, phase: "playing", flipped: [], hideAt: null, turn: otherPlayer(state.turn) };
}

/**
 * Le joueur dont c'est le tour retourne une carte. Ignoré si la carte est déjà visible ou appariée,
 * pendant l'instant où deux cartes différentes sont montrées, ou si la partie est finie.
 */
export function flip(state: MemoryState, index: number, now: number): MemoryState {
  const s = settle(state, now);
  if (s.phase !== "playing") return s;
  if (index < 0 || index >= s.cards.length) return s;
  if (s.owner[index] !== null || s.flipped.includes(index)) return s;

  const flipped = [...s.flipped, index];
  if (flipped.length < 2) return { ...s, flipped };

  const [a, b] = flipped as [number, number];
  const cardA = s.cards[a];
  const cardB = s.cards[b];
  if (!cardA || !cardB) return s;

  if (cardA.object.id === cardB.object.id) {
    const owner = [...s.owner];
    owner[a] = s.turn;
    owner[b] = s.turn;
    const scores: [number, number] = [s.scores[0], s.scores[1]];
    scores[s.turn] += 1;
    const done = owner.every((o) => o !== null);
    return {
      ...s,
      owner,
      scores,
      flipped: [],
      found: [...s.found, { objectId: cardA.object.id, by: s.turn }],
      phase: done ? "finished" : "playing",
    };
  }
  return { ...s, flipped, phase: "mismatch", hideAt: now + MISMATCH_MS };
}

/** Une carte est visible si elle est appariée ou retournée pendant le tour. */
export function isFaceUp(state: MemoryState, index: number): boolean {
  return state.owner[index] !== null || state.flipped.includes(index);
}

/** Vainqueur de la partie terminée : 0, 1 ou "tie" ; null tant que ce n'est pas fini. */
export function memoryWinner(state: MemoryState): MemoryPlayer | "tie" | null {
  if (state.phase !== "finished") return null;
  const [a, b] = state.scores;
  if (a === b) return "tie";
  return a > b ? 0 : 1;
}

/** Dernière paire trouvée (pour l'annoncer dans le panneau du joueur). */
export function lastFound(state: MemoryState): FoundPair | null {
  return state.found[state.found.length - 1] ?? null;
}

export interface MemoryScoreMeta {
  /** Libellé de chaque joueur, dans la langue de la partie (ex. « Mémoire du musée · Or »). */
  labels: readonly [string, string];
  durationMs: number;
  lang: Lang;
  createdAt: number;
  newId(): string;
}

/**
 * Les scores à enregistrer à la fin d'une partie : un par joueur (game "party"), comme le duel.
 * score = correct = paires trouvées par ce joueur ; total = nombre de paires de la grille.
 * Rien tant que la partie n'est pas finie (ni pour une grille vide).
 */
export function memoryScoreEntries(state: MemoryState, meta: MemoryScoreMeta): ScoreEntry[] {
  if (state.phase !== "finished" || state.cards.length === 0) return [];
  const total = state.cards.length / 2;
  return BOTH.map((p) => ({
    id: meta.newId(),
    game: "party",
    label: meta.labels[p],
    score: state.scores[p],
    correct: state.scores[p],
    total,
    durationMs: meta.durationMs,
    lang: meta.lang,
    createdAt: meta.createdAt,
  }));
}

/** Ce que vient de produire un coup, pour le son et l'annonce aux lecteurs d'écran. */
export type MemoryEvent =
  | { kind: "flip"; index: number; object: MuseumObject }
  | { kind: "pair"; object: MuseumObject; by: MemoryPlayer; finished: boolean }
  | { kind: "miss"; index: number; object: MuseumObject; next: MemoryPlayer };

/**
 * Compare l'état avant et après un changement : première carte retournée, paire trouvée ou pas de paire.
 * Rien pour une nouvelle partie ni quand les cartes se retournent (l'annonce « pas de paire » nomme déjà le joueur suivant).
 */
export function moveEvent(before: MemoryState, after: MemoryState): MemoryEvent | null {
  if (before === after || before.cards !== after.cards) return null;
  if (after.found.length > before.found.length) {
    const pair = after.found[after.found.length - 1];
    const card = pair ? after.cards.find((c) => c.object.id === pair.objectId) : undefined;
    if (!pair || !card) return null;
    return { kind: "pair", object: card.object, by: pair.by, finished: after.phase === "finished" };
  }
  if (after.phase === "mismatch" && before.phase !== "mismatch") {
    const index = after.flipped[1];
    const card = index === undefined ? undefined : after.cards[index];
    if (index === undefined || !card) return null;
    return { kind: "miss", index, object: card.object, next: otherPlayer(after.turn) };
  }
  if (after.flipped.length === 1 && before.flipped.length !== 1) {
    const index = after.flipped[0];
    const card = index === undefined ? undefined : after.cards[index];
    if (index === undefined || !card) return null;
    return { kind: "flip", index, object: card.object };
  }
  return null;
}

/** Déplacement du focus dans la grille au clavier (flèches), sans sortir de la grille. */
export function moveFocus(index: number, key: string, columns: number, count: number): number {
  const row = Math.floor(index / columns);
  const col = index % columns;
  const rows = Math.ceil(count / columns);
  let r = row;
  let c = col;
  if (key === "ArrowRight") c = Math.min(columns - 1, col + 1);
  else if (key === "ArrowLeft") c = Math.max(0, col - 1);
  else if (key === "ArrowDown") r = Math.min(rows - 1, row + 1);
  else if (key === "ArrowUp") r = Math.max(0, row - 1);
  else if (key === "Home") c = 0;
  else if (key === "End") c = columns - 1;
  else return index;
  return Math.min(count - 1, r * columns + c);
}
