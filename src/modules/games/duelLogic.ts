import type { Localized, MuseumObject, QuizQuestion } from "../../shared/contracts";
import { museumObjects } from "../../content/museum";
import { quizQuestions } from "../../content/games";

/**
 * Duel face à face (ME-6), en fonctions pures (aucune minuterie : l'écran fournit `now`).
 * Deux joueurs, un téléphone à plat. Le premier qui tape la bonne réponse gagne la manche ;
 * une mauvaise réponse bloque ce joueur 1 s. 7 manches.
 *
 * Aucune question inventée : elles sont construites à partir du contenu sourcé existant.
 * - « Laquelle est la plus ancienne ? » : deux reliques RÉELLES du musée (pas de projection), d'années différentes ;
 * - « Vrai ou faux ? » : une question du quiz avec une réponse proposée (la bonne ou une fausse).
 */

export type DuelPlayer = 0 | 1;

export const DUEL_ROUNDS = 7;
export const WRONG_LOCK_MS = 1_000;
/** Une manche sans bonne réponse se termine après ce délai (personne ne marque). */
export const ROUND_LIMIT_MS = 15_000;

export type DuelQuestion =
  | {
      kind: "older";
      id: string;
      /** Les deux reliques, dans l'ordre d'affichage. */
      items: [MuseumObject, MuseumObject];
      correctIndex: 0 | 1;
      sources: string[];
    }
  | {
      kind: "truefalse";
      id: string;
      question: Localized;
      proposed: Localized;
      /** La bonne réponse du quiz (affichée à la correction quand la proposition était fausse). */
      answer: Localized;
      /** Choix 0 = Vrai, 1 = Faux. */
      correctIndex: 0 | 1;
      sources: string[];
    };

/** Générateur aléatoire injectable (Math.random en vrai, suite fixe dans les tests). */
export type Rng = () => number;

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

/** Reliques utilisables : faits réels uniquement (pas de projection), avec une source. */
export function realObjects(objects: readonly MuseumObject[] = museumObjects): MuseumObject[] {
  return objects.filter((o) => !o.isProjection && o.year <= 2026 && o.source !== null);
}

/** Question « Laquelle est la plus ancienne ? » ; null si les deux reliques ont la même année. */
export function olderQuestion(a: MuseumObject, b: MuseumObject): DuelQuestion | null {
  if (a.year === b.year || a.isProjection || b.isProjection) return null;
  return {
    kind: "older",
    id: `older:${a.id}:${b.id}`,
    items: [a, b],
    correctIndex: a.year < b.year ? 0 : 1,
    sources: [a.source, b.source].filter((s): s is string => s !== null),
  };
}

/** Question « Vrai ou faux ? » : la réponse proposée est le choix `proposedIndex` de la question du quiz. */
export function trueFalseQuestion(q: QuizQuestion, proposedIndex: 0 | 1 | 2 | 3): DuelQuestion {
  return {
    kind: "truefalse",
    id: `tf:${q.id}:${proposedIndex}`,
    question: q.text,
    proposed: q.choices[proposedIndex],
    answer: q.choices[q.correctIndex],
    correctIndex: proposedIndex === q.correctIndex ? 0 : 1,
    sources: q.source ? [q.source] : [],
  };
}

/**
 * Tire `rounds` questions sans répétition, en alternant les deux types.
 * Vrai/faux : une fois sur deux la bonne réponse est proposée, pour que « Vrai » ne soit pas toujours faux.
 */
export function createDuelDeck(rng: Rng = Math.random, rounds: number = DUEL_ROUNDS): DuelQuestion[] {
  const pairs: [MuseumObject, MuseumObject][] = [];
  const objects = shuffle(realObjects(), rng);
  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      const a = objects[i];
      const b = objects[j];
      if (a && b && a.year !== b.year) pairs.push(rng() < 0.5 ? [a, b] : [b, a]);
    }
  }
  const older = shuffle(pairs, rng)
    .map(([a, b]) => olderQuestion(a, b))
    .filter((q): q is DuelQuestion => q !== null);

  const tf = shuffle(quizQuestions, rng).map((q, i) => {
    const wrong = ([0, 1, 2, 3] as const).filter((n) => n !== q.correctIndex);
    const proposed = i % 2 === 0 ? q.correctIndex : (wrong[Math.floor(rng() * wrong.length)] ?? q.correctIndex);
    return trueFalseQuestion(q, proposed);
  });

  // Une relique ne revient pas deux fois dans le même duel : sinon la manche suivante se devine.
  const usedObjects = new Set<string>();
  const olderPicked: DuelQuestion[] = [];
  for (const q of older) {
    if (q.kind !== "older") continue;
    if (usedObjects.has(q.items[0].id) || usedObjects.has(q.items[1].id)) continue;
    usedObjects.add(q.items[0].id);
    usedObjects.add(q.items[1].id);
    olderPicked.push(q);
  }

  const deck: DuelQuestion[] = [];
  let o = 0;
  let t = 0;
  while (deck.length < rounds && (o < olderPicked.length || t < tf.length)) {
    const wantOlder = deck.length % 2 === 0;
    const next = wantOlder ? (olderPicked[o++] ?? tf[t++]) : (tf[t++] ?? olderPicked[o++]);
    if (next) deck.push(next);
  }
  return deck;
}

/* ---------------- Partie ---------------- */

export type RoundResult = DuelPlayer | "none";

export interface DuelState {
  deck: readonly DuelQuestion[];
  round: number; // index de la manche en cours ; === deck.length quand c'est fini
  phase: "playing" | "revealed" | "finished";
  roundStartedAt: number;
  scores: readonly [number, number];
  lockedUntil: readonly [number, number];
  /** Choix faux déjà tapés par chaque joueur pendant la manche (pour l'affichage). */
  wrong: readonly [readonly number[], readonly number[]];
  results: readonly RoundResult[];
}

export function createDuel(deck: readonly DuelQuestion[], now: number): DuelState {
  return {
    deck,
    round: 0,
    phase: deck.length === 0 ? "finished" : "playing",
    roundStartedAt: now,
    scores: [0, 0],
    lockedUntil: [0, 0],
    wrong: [[], []],
    results: [],
  };
}

export function currentQuestion(state: DuelState): DuelQuestion | null {
  return state.deck[state.round] ?? null;
}

export function isLocked(state: DuelState, player: DuelPlayer, now: number): boolean {
  return now < state.lockedUntil[player];
}

/** Un joueur tape un choix. Ignoré si la manche n'est pas en jeu ou si ce joueur est bloqué. */
export function tap(state: DuelState, player: DuelPlayer, choice: 0 | 1, now: number): DuelState {
  const q = currentQuestion(state);
  if (state.phase !== "playing" || !q || isLocked(state, player, now)) return state;
  if (state.wrong[player].includes(choice)) return state;

  if (choice === q.correctIndex) {
    const scores: [number, number] = [state.scores[0], state.scores[1]];
    scores[player] += 1;
    return { ...state, phase: "revealed", scores, results: [...state.results, player] };
  }
  const lockedUntil: [number, number] = [state.lockedUntil[0], state.lockedUntil[1]];
  lockedUntil[player] = now + WRONG_LOCK_MS;
  const wrong: [readonly number[], readonly number[]] = [state.wrong[0], state.wrong[1]];
  wrong[player] = [...wrong[player], choice];
  return { ...state, lockedUntil, wrong };
}

/** Temps écoulé sans bonne réponse : la manche se termine, personne ne marque. */
export function expireRound(state: DuelState, now: number, limitMs: number = ROUND_LIMIT_MS): DuelState {
  if (state.phase !== "playing" || now - state.roundStartedAt < limitMs) return state;
  return { ...state, phase: "revealed", results: [...state.results, "none"] };
}

export function roundMsLeft(state: DuelState, now: number, limitMs: number = ROUND_LIMIT_MS): number {
  return Math.max(0, limitMs - (now - state.roundStartedAt));
}

/** Passe à la manche suivante (ou termine le duel) après la révélation. */
export function nextRound(state: DuelState, now: number): DuelState {
  if (state.phase !== "revealed") return state;
  const round = state.round + 1;
  if (round >= state.deck.length) return { ...state, round, phase: "finished" };
  return { ...state, round, phase: "playing", roundStartedAt: now, lockedUntil: [0, 0], wrong: [[], []] };
}

/** Vainqueur du duel terminé : 0, 1 ou "tie" ; null tant que ce n'est pas fini. */
export function duelWinner(state: DuelState): DuelPlayer | "tie" | null {
  if (state.phase !== "finished") return null;
  const [a, b] = state.scores;
  if (a === b) return "tie";
  return a > b ? 0 : 1;
}

/** Dernier résultat de manche (pour l'écran de révélation). */
export function lastResult(state: DuelState): RoundResult | null {
  return state.results[state.results.length - 1] ?? null;
}
