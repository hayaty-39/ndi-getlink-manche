import { describe, expect, it } from "vitest";
import { museumObjects } from "../../content/museum";
import { quizQuestions } from "../../content/games";
import {
  createDuel,
  createDuelDeck,
  currentQuestion,
  DUEL_ROUNDS,
  duelWinner,
  expireRound,
  isLocked,
  lastResult,
  nextRound,
  olderQuestion,
  realObjects,
  ROUND_LIMIT_MS,
  tap,
  trueFalseQuestion,
  WRONG_LOCK_MS,
  type DuelQuestion,
  type DuelState,
} from "./duelLogic";

/** Générateur déterministe pour les tests. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const deck = (): DuelQuestion[] => createDuelDeck(seeded(42));
const right = (s: DuelState) => currentQuestion(s)?.correctIndex ?? 0;
const wrongOf = (s: DuelState): 0 | 1 => (right(s) === 0 ? 1 : 0);

describe("contenu du duel", () => {
  it("n'utilise que des reliques réelles et sourcées (aucune projection)", () => {
    const real = realObjects();
    expect(real.length).toBeGreaterThan(0);
    for (const o of real) {
      expect(o.isProjection).toBe(false);
      expect(o.year).toBeLessThanOrEqual(2026);
      expect(o.source).not.toBeNull();
    }
    expect(real.length).toBe(museumObjects.filter((o) => !o.isProjection).length);
  });

  it("« plus ancienne » : la bonne réponse est l'année la plus petite ; même année = pas de question", () => {
    const [a, b] = realObjects().sort((x, y) => x.year - y.year);
    if (!a || !b || a.year === b.year) throw new Error("contenu inattendu");
    expect(olderQuestion(a, b)?.correctIndex).toBe(0);
    expect(olderQuestion(b, a)?.correctIndex).toBe(1);
    expect(olderQuestion(a, { ...b, year: a.year })).toBeNull();
    expect(olderQuestion(a, { ...b, isProjection: true })).toBeNull();
  });

  it("« vrai ou faux » : vrai seulement si la réponse proposée est la bonne, source conservée", () => {
    const q = quizQuestions[0];
    if (!q) throw new Error("quiz vide");
    expect(trueFalseQuestion(q, q.correctIndex).correctIndex).toBe(0);
    const other = q.correctIndex === 0 ? 1 : 0;
    expect(trueFalseQuestion(q, other).correctIndex).toBe(1);
    expect(trueFalseQuestion(q, other).sources).toEqual(q.source ? [q.source] : []);
    const tf = trueFalseQuestion(q, other);
    expect(tf.kind === "truefalse" && tf.answer).toEqual(q.choices[q.correctIndex]);
  });

  it("tire 7 questions différentes, en alternant les deux types, sans relique répétée", () => {
    for (const seed of [1, 7, 42, 2026]) {
      const d = createDuelDeck(seeded(seed));
      expect(d).toHaveLength(DUEL_ROUNDS);
      expect(new Set(d.map((q) => q.id)).size).toBe(DUEL_ROUNDS);
      expect(d.map((q) => q.kind)).toEqual(["older", "truefalse", "older", "truefalse", "older", "truefalse", "older"]);
      const ids = d.flatMap((q) => (q.kind === "older" ? q.items.map((o) => o.id) : []));
      expect(new Set(ids).size).toBe(ids.length);
      for (const q of d) expect(q.sources.length).toBeGreaterThan(0);
    }
  });

  it("propose parfois « Vrai », parfois « Faux »", () => {
    const answers = new Set(
      [1, 2, 3, 4, 5].flatMap((seed) =>
        createDuelDeck(seeded(seed)).filter((q) => q.kind === "truefalse").map((q) => q.correctIndex),
      ),
    );
    expect(answers).toEqual(new Set([0, 1]));
  });
});

describe("manches", () => {
  it("le premier qui tape la bonne réponse gagne la manche ; l'autre ne peut plus jouer", () => {
    let s = createDuel(deck(), 0);
    s = tap(s, 1, right(s), 500);
    expect(s.phase).toBe("revealed");
    expect(s.scores).toEqual([0, 1]);
    expect(lastResult(s)).toBe(1);
    const after = tap(s, 0, right(s), 600);
    expect(after).toBe(s);
  });

  it("une mauvaise réponse bloque ce joueur 1 s, pas l'autre", () => {
    let s = createDuel(deck(), 0);
    s = tap(s, 0, wrongOf(s), 100);
    expect(isLocked(s, 0, 100 + WRONG_LOCK_MS - 1)).toBe(true);
    expect(isLocked(s, 1, 200)).toBe(false);
    // bloqué : son tap est ignoré
    expect(tap(s, 0, right(s), 500)).toBe(s);
    // l'autre peut gagner pendant ce temps
    const won = tap(s, 1, right(s), 500);
    expect(won.scores).toEqual([0, 1]);
  });

  it("après le blocage, le joueur peut encore trouver la bonne réponse", () => {
    let s = createDuel(deck(), 0);
    s = tap(s, 0, wrongOf(s), 100);
    s = tap(s, 0, right(s), 100 + WRONG_LOCK_MS);
    expect(s.scores).toEqual([1, 0]);
  });

  it("taper deux fois le même mauvais choix ne rebloque pas", () => {
    let s = createDuel(deck(), 0);
    const w = wrongOf(s);
    s = tap(s, 0, w, 100);
    const again = tap(s, 0, w, 100 + WRONG_LOCK_MS);
    expect(again).toBe(s);
  });

  it("sans bonne réponse en 15 s, la manche se termine et personne ne marque", () => {
    let s = createDuel(deck(), 0);
    expect(expireRound(s, ROUND_LIMIT_MS - 1)).toBe(s);
    s = expireRound(s, ROUND_LIMIT_MS);
    expect(s.phase).toBe("revealed");
    expect(lastResult(s)).toBe("none");
    expect(s.scores).toEqual([0, 0]);
  });

  it("passe à la manche suivante avec blocages et erreurs remis à zéro", () => {
    let s = createDuel(deck(), 0);
    s = tap(s, 0, wrongOf(s), 100);
    s = tap(s, 1, right(s), 200);
    s = nextRound(s, 5_000);
    expect(s.round).toBe(1);
    expect(s.phase).toBe("playing");
    expect(s.roundStartedAt).toBe(5_000);
    expect(s.lockedUntil).toEqual([0, 0]);
    expect(s.wrong).toEqual([[], []]);
    // nextRound ne fait rien pendant une manche en jeu
    expect(nextRound(s, 6_000)).toBe(s);
  });
});

describe("fin du duel", () => {
  function play(winners: (0 | 1 | "none")[]): DuelState {
    let s = createDuel(deck(), 0);
    let t = 0;
    for (const w of winners) {
      s = w === "none" ? expireRound(s, s.roundStartedAt + ROUND_LIMIT_MS) : tap(s, w, right(s), (t += 100));
      s = nextRound(s, (t += 100));
    }
    return s;
  }

  it("7 manches puis le vainqueur", () => {
    const s = play([0, 1, 0, 0, 1, "none", 0]);
    expect(s.phase).toBe("finished");
    expect(s.scores).toEqual([4, 2]);
    expect(duelWinner(s)).toBe(0);
    expect(s.results).toEqual([0, 1, 0, 0, 1, "none", 0]);
  });

  it("égalité possible si une manche n'a pas de gagnant", () => {
    const s = play([0, 1, 0, 1, 0, 1, "none"]);
    expect(duelWinner(s)).toBe("tie");
  });

  it("pas de vainqueur tant que ce n'est pas fini", () => {
    expect(duelWinner(createDuel(deck(), 0))).toBeNull();
  });
});
