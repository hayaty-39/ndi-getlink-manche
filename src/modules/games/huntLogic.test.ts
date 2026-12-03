import { describe, expect, it } from "vitest";
import type { ProgressData } from "../../shared/contracts";
import { treasureBadges, treasureRiddles, treasureSecret } from "../../content/games";
import {
  badgeIdFor,
  huntView,
  isCorrect,
  MAX_HINTS,
  resetHunt,
  revealHint,
  SECRET_BADGE,
  solveRiddle,
} from "./huntLogic";

const empty = (): ProgressData => ({
  completedExhibitions: [],
  solvedRiddles: [],
  quizScore: 0,
  lastVisitedPage: "/",
  badges: [],
  treasurePoints: 0,
  hintsUsed: {},
});
const apply = (p: ProgressData, patch: Partial<ProgressData> | null): ProgressData => ({ ...p, ...(patch ?? {}) });

describe("treasureHunt", () => {
  it("commence à la 1re énigme, 100 points possibles", () => {
    const v = huntView(empty());
    expect(v.current?.id).toBe("riddle-01");
    expect(v.currentIndex).toBe(0);
    expect(v.potentialPoints).toBe(100);
    expect(v.finished).toBe(false);
  });

  it("chaque indice coûte 20 points, au plus 3 indices", () => {
    let p = empty();
    for (let i = 0; i < MAX_HINTS; i++) p = apply(p, revealHint(p, "riddle-01"));
    expect(huntView(p).potentialPoints).toBe(40);
    expect(revealHint(p, "riddle-01")).toBeNull();
  });

  it("résoudre donne le badge, les points et passe à l'énigme suivante", () => {
    let p = apply(empty(), revealHint(empty(), "riddle-01"));
    p = apply(p, solveRiddle(p, "riddle-01"));
    expect(p.badges).toEqual([badgeIdFor("riddle-01")]);
    expect(p.treasurePoints).toBe(80);
    expect(huntView(p).current?.id).toBe("riddle-02");
  });

  it("une énigme résolue ne peut plus l'être ni recevoir d'indice", () => {
    const p = apply(empty(), solveRiddle(empty(), "riddle-01"));
    expect(solveRiddle(p, "riddle-01")).toBeNull();
    expect(revealHint(p, "riddle-01")).toBeNull();
  });

  it("les 5 résolues : fini, badge secret, total = somme des points", () => {
    let p = apply(empty(), revealHint(empty(), "riddle-03"));
    for (const r of treasureRiddles) p = apply(p, solveRiddle(p, r.id));
    const v = huntView(p);
    expect(v.finished).toBe(true);
    expect(v.current).toBeNull();
    expect(p.badges).toContain(SECRET_BADGE);
    expect(p.treasurePoints).toBe(480);
    expect(v.totalPoints).toBe(480);
  });

  it("reprend là où on s'était arrêté (progression relue)", () => {
    let p = empty();
    p = apply(p, solveRiddle(p, "riddle-01"));
    p = apply(p, solveRiddle(p, "riddle-02"));
    p = apply(p, revealHint(p, "riddle-03"));
    const v = huntView(structuredClone(p));
    expect(v.current?.id).toBe("riddle-03");
    expect(v.hintsUsed).toBe(1);
  });

  it("recommencer n'efface que la chasse", () => {
    let p: ProgressData = { ...empty(), solvedRiddles: ["autre-jeu"], badges: ["museum:x"], hintsUsed: { autre: 2 } };
    p = apply(p, revealHint(p, "riddle-01"));
    p = apply(p, solveRiddle(p, "riddle-01"));
    const r = apply(p, resetHunt(p));
    expect(r.solvedRiddles).toEqual(["autre-jeu"]);
    expect(r.badges).toEqual(["museum:x"]);
    expect(r.hintsUsed).toEqual({ autre: 2 });
    expect(r.treasurePoints).toBe(0);
    expect(huntView(r).current?.id).toBe("riddle-01");
  });

  it("vérifie la réponse avec correctIndex", () => {
    const r = treasureRiddles[0]!;
    expect(isCorrect(r, r.correctIndex ?? -1)).toBe(true);
    expect(isCorrect(r, ((r.correctIndex ?? 0) + 1) % 4)).toBe(false);
  });

  it("chaque énigme a un badge FR/EN ; l'objet secret est une projection", () => {
    for (const r of treasureRiddles) {
      expect(treasureBadges[r.id]?.fr.trim(), r.id).toBeTruthy();
      expect(treasureBadges[r.id]?.en.trim(), r.id).toBeTruthy();
    }
    expect(treasureSecret.isProjection).toBe(true);
  });
});
