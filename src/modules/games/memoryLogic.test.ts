import { describe, expect, it } from "vitest";
import type { MuseumObject } from "../../shared/contracts";
import { museumObjects } from "../../content/museum";
import {
  createMemoryDeck,
  createMemoryGame,
  flip,
  isFaceUp,
  lastFound,
  MEMORY_PAIRS,
  memoryObjects,
  memoryScoreEntries,
  memoryWinner,
  MISMATCH_MS,
  moveEvent,
  moveFocus,
  settle,
  type MemoryCard,
  type MemoryState,
} from "./memoryLogic";

function obj(id: string, year: number, isProjection = false): MuseumObject {
  return {
    id,
    roomId: "inventions",
    year,
    category: "invention",
    title: { fr: `Titre ${id}`, en: `Title ${id}` },
    summary: { fr: "", en: "" },
    details: { fr: "", en: "" },
    imageSrc: `/images/museum/${id}.svg`,
    isProjection,
    source: isProjection ? null : `Source ${id}`,
  };
}

/** Une grille connue : a a b b (indices 0..3). */
function smallGame(): MemoryState {
  const a = obj("a", 2010);
  const b = obj("b", 2015);
  const cards: MemoryCard[] = [
    { key: "a:1", object: a },
    { key: "a:2", object: a },
    { key: "b:1", object: b },
    { key: "b:2", object: b },
  ];
  return createMemoryGame(cards, 0);
}

/** Suite pseudo-aléatoire fixe pour des tests reproductibles. */
function seeded(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe("memoryLogic : le jeu de cartes", () => {
  it("le paquet a 8 reliques différentes, chacune exactement deux fois, toutes avec image et source ou étiquette", () => {
    const deck = createMemoryDeck(seeded());
    expect(deck).toHaveLength(MEMORY_PAIRS * 2);
    const counts = new Map<string, number>();
    for (const c of deck) counts.set(c.object.id, (counts.get(c.object.id) ?? 0) + 1);
    expect(counts.size).toBe(MEMORY_PAIRS);
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect(new Set(deck.map((c) => c.key)).size).toBe(deck.length);
    for (const c of deck) {
      expect(c.object.imageSrc).toMatch(/^\/images\//); // image locale uniquement
      if (!c.object.isProjection) expect(c.object.source).not.toBeNull();
      if (c.object.year > 2026) expect(c.object.isProjection).toBe(true);
    }
  });

  it("le musée a assez de reliques pour 8 paires", () => {
    expect(memoryObjects(museumObjects).length).toBeGreaterThanOrEqual(MEMORY_PAIRS);
  });

  it("deux reliques différentes n'ont jamais le même dessin", () => {
    const images = memoryObjects(museumObjects).map((o) => o.imageSrc);
    expect(new Set(images).size).toBe(images.length);
    const twin = { ...obj("z", 2016), imageSrc: obj("y", 2014).imageSrc };
    expect(memoryObjects([obj("y", 2014), twin]).map((o) => o.id)).toEqual(["y"]);
  });

  it("une relique réelle sans source est écartée ; une projection est gardée", () => {
    const sansSource = { ...obj("x", 2012), source: null };
    const projection = obj("p", 2040, true);
    expect(memoryObjects([sansSource, projection, obj("y", 2014)]).map((o) => o.id)).toEqual(["p", "y"]);
  });

  it("paire trouvée : 1 point, les cartes restent visibles, le même joueur rejoue", () => {
    let g = smallGame();
    g = flip(g, 0, 0);
    expect(isFaceUp(g, 0)).toBe(true);
    g = flip(g, 1, 10);
    expect(g.scores).toEqual([1, 0]);
    expect(g.owner[0]).toBe(0);
    expect(g.owner[1]).toBe(0);
    expect(g.flipped).toEqual([]);
    expect(g.turn).toBe(0);
    expect(lastFound(g)).toEqual({ objectId: "a", by: 0 });
  });

  it("pas de paire : les deux cartes restent visibles un instant, puis c'est à l'autre joueur", () => {
    let g = smallGame();
    g = flip(g, 0, 0);
    g = flip(g, 2, 100);
    expect(g.phase).toBe("mismatch");
    expect(isFaceUp(g, 0) && isFaceUp(g, 2)).toBe(true);
    // Pendant l'instant de révélation, toucher une carte ne fait rien.
    expect(flip(g, 1, 100 + MISMATCH_MS - 1)).toEqual(g);
    g = settle(g, 100 + MISMATCH_MS);
    expect(g.phase).toBe("playing");
    expect(g.flipped).toEqual([]);
    expect(g.turn).toBe(1);
    expect(isFaceUp(g, 0)).toBe(false);
  });

  it("toucher après l'instant de révélation retourne directement les cartes et joue pour l'autre joueur", () => {
    let g = smallGame();
    g = flip(g, 0, 0);
    g = flip(g, 2, 0);
    g = flip(g, 1, MISMATCH_MS + 5);
    expect(g.turn).toBe(1);
    expect(g.flipped).toEqual([1]);
  });

  it("une carte déjà retournée ou appariée ne compte pas deux fois", () => {
    let g = smallGame();
    g = flip(g, 0, 0);
    expect(flip(g, 0, 1)).toEqual(g);
    g = flip(g, 1, 2);
    expect(flip(g, 0, 3)).toEqual(g);
    expect(flip(g, 99, 3)).toEqual(g);
  });

  it("toutes les paires trouvées : fin de partie, vainqueur ou égalité", () => {
    let g = smallGame();
    g = flip(g, 0, 0);
    g = flip(g, 1, 0); // Or : a
    g = flip(g, 2, 0);
    g = flip(g, 3, 0); // Or : b
    expect(g.phase).toBe("finished");
    expect(memoryWinner(g)).toBe(0);
    expect(flip(g, 0, 10)).toEqual(g);

    let t = smallGame();
    t = flip(t, 0, 0);
    t = flip(t, 2, 0); // raté : à Cyan
    t = flip(t, 0, MISMATCH_MS);
    t = flip(t, 1, MISMATCH_MS); // Cyan : a
    t = flip(t, 0, MISMATCH_MS); // carte appariée : ignorée
    expect(t.turn).toBe(1);
    expect(memoryWinner(t)).toBeNull();
    t = flip(t, 2, MISMATCH_MS);
    t = flip(t, 3, MISMATCH_MS); // Cyan : b
    expect(memoryWinner(t)).toBe(1);

    const tie = { ...g, scores: [4, 4] as const };
    expect(memoryWinner(tie)).toBe("tie");
  });

  it("une partie sans carte est finie d'emblée", () => {
    expect(createMemoryGame([]).phase).toBe("finished");
  });
});

describe("memoryLogic : ce que produit chaque coup (son et annonce)", () => {
  it("première carte, paire, pas de paire, retour des cartes, nouvelle partie", () => {
    const g0 = smallGame();
    const g1 = flip(g0, 2, 0);
    expect(moveEvent(g0, g1)).toMatchObject({ kind: "flip", index: 2, object: { id: "b" } });

    const g2 = flip(g1, 3, 0);
    expect(moveEvent(g1, g2)).toMatchObject({ kind: "pair", by: 0, finished: false, object: { id: "b" } });

    const g3 = flip(flip(g2, 0, 0), 1, 0);
    expect(moveEvent(flip(g2, 0, 0), g3)).toMatchObject({ kind: "pair", finished: true });

    const m1 = flip(g0, 0, 0);
    const m2 = flip(m1, 2, 0);
    expect(moveEvent(m1, m2)).toMatchObject({ kind: "miss", index: 2, next: 1, object: { id: "b" } });

    // Les cartes se retournent : rien à annoncer de plus.
    const m3 = settle(m2, MISMATCH_MS);
    expect(moveEvent(m2, m3)).toBeNull();
    // Toucher juste après l'instant de révélation : c'est une nouvelle première carte (pour l'autre joueur).
    expect(moveEvent(m2, flip(m2, 1, MISMATCH_MS))).toMatchObject({ kind: "flip", index: 1 });

    expect(moveEvent(g0, g0)).toBeNull();
    expect(moveEvent(g2, smallGame())).toBeNull();
  });
});

describe("memoryLogic : scores enregistrés à la fin de la partie", () => {
  const meta = () => {
    let n = 0;
    return {
      labels: ["Mémoire du musée · Or", "Mémoire du musée · Cyan"] as const,
      durationMs: 90_000,
      lang: "fr" as const,
      createdAt: 1234,
      newId: () => `id-${++n}`,
    };
  };

  it("rien tant que la partie n'est pas finie, ni pour une grille vide", () => {
    expect(memoryScoreEntries(smallGame(), meta())).toEqual([]);
    expect(memoryScoreEntries(createMemoryGame([]), meta())).toEqual([]);
  });

  it("un score par joueur, au format ScoreEntry, avec game \"party\"", () => {
    let g = smallGame();
    g = flip(g, 0, 0);
    g = flip(g, 2, 0); // raté : à Cyan
    g = flip(g, 0, MISMATCH_MS);
    g = flip(g, 1, MISMATCH_MS); // Cyan : a
    g = flip(g, 2, MISMATCH_MS);
    g = flip(g, 3, MISMATCH_MS); // Cyan : b
    expect(memoryScoreEntries(g, meta())).toEqual([
      { id: "id-1", game: "party", label: "Mémoire du musée · Or", score: 0, correct: 0, total: 2, durationMs: 90_000, lang: "fr", createdAt: 1234 },
      { id: "id-2", game: "party", label: "Mémoire du musée · Cyan", score: 2, correct: 2, total: 2, durationMs: 90_000, lang: "fr", createdAt: 1234 },
    ]);
  });
});

describe("memoryLogic : navigation au clavier dans la grille 4 × 4", () => {
  it("les flèches déplacent le focus sans sortir de la grille", () => {
    expect(moveFocus(0, "ArrowRight", 4, 16)).toBe(1);
    expect(moveFocus(3, "ArrowRight", 4, 16)).toBe(3);
    expect(moveFocus(0, "ArrowLeft", 4, 16)).toBe(0);
    expect(moveFocus(1, "ArrowDown", 4, 16)).toBe(5);
    expect(moveFocus(13, "ArrowDown", 4, 16)).toBe(13);
    expect(moveFocus(5, "ArrowUp", 4, 16)).toBe(1);
    expect(moveFocus(6, "Home", 4, 16)).toBe(4);
    expect(moveFocus(4, "End", 4, 16)).toBe(7);
    expect(moveFocus(4, "a", 4, 16)).toBe(4);
  });
});
