import { describe, expect, it } from "vitest";
import { museumObjects } from "../../content/museum";
import {
  applyHint,
  buildLevels,
  createTorchGame,
  currentLevel,
  expireLevel,
  findableObjects,
  foundCount,
  HINT_FACTOR,
  isLit,
  ITEMS_PER_LEVEL,
  itemUnderLamp,
  lampRadius,
  LEVEL_TIME_MS,
  moveLamp,
  nextLevel,
  pick,
  starsFor,
  TORCH_LEVELS,
  totalStars,
  type TorchLevel,
  type TorchState,
} from "./torchLogic";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const levels = (): TorchLevel[] => buildLevels(seeded(7));
const target = (s: TorchState) => {
  const l = currentLevel(s);
  const item = l?.items.find((i) => i.object.id === l.target.id);
  if (!l || !item) throw new Error("niveau sans cible");
  return { level: l, item };
};
const decoy = (s: TorchState) => {
  const l = currentLevel(s);
  const item = l?.items.find((i) => i.object.id !== l.target.id);
  if (!item) throw new Error("niveau sans leurre");
  return item;
};

describe("niveaux", () => {
  it("5 niveaux, une relique réelle différente à chaque fois, présente dans la réserve", () => {
    for (const seed of [1, 7, 42, 2026]) {
      const ls = buildLevels(seeded(seed));
      expect(ls).toHaveLength(TORCH_LEVELS);
      expect(new Set(ls.map((l) => l.target.id)).size).toBe(TORCH_LEVELS);
      ls.forEach((l, i) => {
        expect(l.target.isProjection).toBe(false);
        expect(l.target.source).not.toBeNull();
        expect(l.items).toHaveLength(ITEMS_PER_LEVEL[i] ?? 0);
        expect(l.items.filter((it) => it.object.id === l.target.id)).toHaveLength(1);
        expect(new Set(l.items.map((it) => it.object.id)).size).toBe(l.items.length);
        for (const it of l.items) {
          expect(it.x).toBeGreaterThanOrEqual(0);
          expect(it.x).toBeLessThanOrEqual(1);
          expect(it.y).toBeGreaterThanOrEqual(0);
          expect(it.y).toBeLessThanOrEqual(1);
        }
      });
      // la lampe rétrécit
      expect(ls.map((l) => l.radius)).toEqual([...ls.map((l) => l.radius)].sort((a, b) => b - a));
    }
  });

  it("seuls les faits réels peuvent être cherchés (les projections ne sont que des leurres)", () => {
    expect(findableObjects().every((o) => !o.isProjection && o.year <= 2026)).toBe(true);
    expect(findableObjects().length).toBe(museumObjects.filter((o) => !o.isProjection).length);
  });

  it("les objets ne se superposent pas", () => {
    for (const l of buildLevels(seeded(3))) {
      for (const a of l.items) {
        for (const b of l.items) {
          if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.12);
        }
      }
    }
  });
});

describe("lampe", () => {
  it("éclaire un cercle ; l'indice et le mouvement réduit l'élargissent", () => {
    const l = levels()[0];
    if (!l) throw new Error();
    expect(lampRadius(l, true, false)).toBeCloseTo(l.radius * HINT_FACTOR);
    expect(lampRadius(l, false, true)).toBeGreaterThan(l.radius);
    expect(isLit({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.6 }, 0.1)).toBe(true);
    expect(isLit({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.7 }, 0.1)).toBe(false);
  });

  it("au clavier, la lampe se déplace sans sortir de la scène", () => {
    expect(moveLamp({ x: 0.5, y: 0.5 }, 1, 0)).toEqual({ x: 0.55, y: 0.5 });
    expect(moveLamp({ x: 0.99, y: 0.01 }, 1, -1)).toEqual({ x: 1, y: 0 });
  });

  it("Entrée choisit l'objet éclairé le plus proche du centre, rien dans le noir", () => {
    const s = createTorchGame(levels(), 0);
    const { level, item } = target(s);
    expect(itemUnderLamp(level, item, level.radius)?.object.id).toBe(level.target.id);
    expect(itemUnderLamp(level, { x: item.x + 0.9, y: item.y + 0.9 }, 0.01)).toBeNull();
  });
});

describe("étoiles", () => {
  it("3 en 10 s, 2 en 20 s, 1 ensuite, 0 si pas trouvé ; l'indice plafonne à 2", () => {
    expect(starsFor(true, 10_000, false)).toBe(3);
    expect(starsFor(true, 10_001, false)).toBe(2);
    expect(starsFor(true, 20_001, false)).toBe(1);
    expect(starsFor(true, 5_000, true)).toBe(2);
    expect(starsFor(true, 25_000, true)).toBe(1);
    expect(starsFor(false, 5_000, false)).toBe(0);
    expect(starsFor(true, LEVEL_TIME_MS + 1, false)).toBe(0);
  });
});

describe("partie", () => {
  it("trouver la relique éclairée termine le niveau avec ses étoiles", () => {
    let s = createTorchGame(levels(), 0);
    const { level, item } = target(s);
    s = pick(s, level.target.id, item, level.radius, 4_000);
    expect(s.phase).toBe("levelEnd");
    expect(s.results[0]).toMatchObject({ found: true, stars: 3, elapsedMs: 4_000 });
  });

  it("on ne peut pas choisir un objet dans le noir", () => {
    const s = createTorchGame(levels(), 0);
    const { level, item } = target(s);
    const far = { x: item.x > 0.5 ? 0 : 1, y: item.y > 0.5 ? 0 : 1 };
    expect(pick(s, level.target.id, far, 0.05, 1_000)).toBe(s);
  });

  it("un mauvais objet est nommé et la recherche continue", () => {
    let s = createTorchGame(levels(), 0);
    const d = decoy(s);
    s = pick(s, d.object.id, d, 0.3, 2_000);
    expect(s.phase).toBe("searching");
    expect(s.wrongPicks).toEqual([d.object.id]);
    expect(pick(s, d.object.id, d, 0.3, 2_500)).toBe(s);
  });

  it("l'indice ne sert qu'une fois par niveau et est remis à zéro au niveau suivant", () => {
    let s = applyHint(createTorchGame(levels(), 0));
    expect(s.hintUsed).toBe(true);
    expect(applyHint(s)).toBe(s);
    const { level, item } = target(s);
    s = pick(s, level.target.id, item, level.radius, 1_000);
    expect(s.results[0]?.stars).toBe(2);
    s = nextLevel(s, 5_000);
    expect(s.hintUsed).toBe(false);
    expect(s.levelStartedAt).toBe(5_000);
  });

  it("après 30 s le niveau se termine sans étoile, et un choix tardif ne compte pas", () => {
    let s = createTorchGame(levels(), 0);
    expect(expireLevel(s, LEVEL_TIME_MS - 1)).toBe(s);
    const late = pick(s, target(s).level.target.id, target(s).item, 1, LEVEL_TIME_MS + 10);
    expect(late.results[0]).toMatchObject({ found: false, stars: 0 });
    s = expireLevel(s, LEVEL_TIME_MS);
    expect(s.phase).toBe("levelEnd");
    expect(s.results[0]?.found).toBe(false);
  });

  it("5 niveaux puis fin, avec le total d'étoiles", () => {
    let s = createTorchGame(levels(), 0);
    let t = 0;
    for (let i = 0; i < TORCH_LEVELS; i++) {
      const { level, item } = target(s);
      s = i === 2 ? expireLevel(s, s.levelStartedAt + LEVEL_TIME_MS) : pick(s, level.target.id, item, 1, (t += 3_000));
      s = nextLevel(s, (t += 1_000));
      t = s.levelStartedAt;
    }
    expect(s.phase).toBe("finished");
    expect(foundCount(s)).toBe(4);
    expect(totalStars(s)).toBe(12);
  });
});
