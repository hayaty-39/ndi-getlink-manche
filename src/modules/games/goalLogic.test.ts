import { describe, expect, it } from "vitest";
import {
  BALL_R,
  createGoalMatch,
  dash,
  FIELD_H,
  FIELD_W,
  GOAL_CALM,
  GOAL_DEPTH,
  GOAL_NORMAL,
  goalScoreEntries,
  kickoff,
  MATCH_MS,
  PLAYER_R,
  stepGoal,
  timeLeftMs,
  type GoalMatch,
  type Striker,
} from "./goalLogic";

/** Tirage pseudo-aléatoire reproductible (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fait tourner le match par images de 16 ms. */
function run(match: GoalMatch, ms: number): GoalMatch {
  let m = match;
  for (let t = 0; t < ms; t += 16) m = stepGoal(m, 16);
  return m;
}

/** Place les joueurs et le ballon (les autres valeurs restent celles du match). */
function arrange(
  match: GoalMatch,
  a: Partial<Striker>,
  b: Partial<Striker>,
  ball: Partial<GoalMatch["ball"]>,
): GoalMatch {
  return {
    ...match,
    strikers: [{ ...match.strikers[0], ...a }, { ...match.strikers[1], ...b }],
    ball: { ...match.ball, ...ball },
  };
}

const zero = () => 0;

describe("But dans le tunnel : coup d'envoi", () => {
  it("chacun devant son but, le ballon au centre, 0 à 0", () => {
    const m = createGoalMatch(GOAL_NORMAL, seeded(1));
    expect(m.ball).toEqual({ x: FIELD_W / 2, y: FIELD_H / 2, vx: 0, vy: 0 });
    expect(m.strikers[0].y).toBeLessThan(FIELD_H / 2);
    expect(m.strikers[1].y).toBeGreaterThan(FIELD_H / 2);
    expect(m.strikers[0].y + m.strikers[1].y).toBeCloseTo(FIELD_H);
    expect(m.score).toEqual([0, 0]);
    expect(m.result).toBeNull();
    for (const s of m.strikers) {
      expect(s.angle).toBeGreaterThanOrEqual(0);
      expect(s.angle).toBeLessThan(2 * Math.PI);
    }
  });

  it("le coup d'envoi après un but remet tout le monde en place et garde le score et le temps", () => {
    const m = { ...createGoalMatch(GOAL_NORMAL, zero), score: [1, 0] as const, elapsedMs: 5000, goalBy: 0 as const };
    const moved = arrange(m, { x: 1, y: 1 }, { x: 6, y: 9 }, { x: 2, y: 2, vx: 3 });
    const k = kickoff(moved, zero);
    expect(k.goalBy).toBeNull();
    expect(k.score).toEqual([1, 0]);
    expect(k.elapsedMs).toBe(5000);
    expect(k.ball).toEqual({ x: FIELD_W / 2, y: FIELD_H / 2, vx: 0, vy: 0 });
    expect(k.strikers[0].x).toBe(FIELD_W / 2);
  });
});

describe("But dans le tunnel : le joueur tourne, puis fonce", () => {
  it("un tour complet en 1,6 s (2,4 s en mouvement réduit)", () => {
    const normal = run(createGoalMatch(GOAL_NORMAL, zero), 400);
    expect(normal.strikers[0].angle).toBeCloseTo(Math.PI / 2, 1);
    const calm = run(createGoalMatch(GOAL_CALM, zero), 600);
    expect(calm.strikers[0].angle).toBeCloseTo(Math.PI / 2, 1);
  });

  it("un appui le fait foncer dans la direction de sa flèche ; un 2e appui pendant la charge est ignoré", () => {
    const start = arrange(createGoalMatch(GOAL_NORMAL, zero), { angle: 0 }, { x: 1 }, { x: 1, y: 8 });
    const d = dash(start, 0);
    expect(d.strikers[0].vx).toBeCloseTo(GOAL_NORMAL.dashSpeed);
    expect(d.strikers[0].dashLeftMs).toBe(GOAL_NORMAL.dashMs);
    expect(dash(d, 0)).toBe(d);
    const after = run(d, 352);
    expect(after.strikers[0].x - start.strikers[0].x).toBeCloseTo((GOAL_NORMAL.dashSpeed * 352) / 1000, 1);
    expect(after.strikers[0].angle).toBe(0);
    // Après la charge, il glisse puis s'arrête et se remet à tourner.
    const later = run(after, 1500);
    expect(Math.hypot(later.strikers[0].vx, later.strikers[0].vy)).toBeLessThan(0.01);
    expect(later.strikers[0].angle).toBeGreaterThan(0);
  });

  it("un joueur ne sort jamais du terrain et n'entre pas dans les buts", () => {
    let m = arrange(createGoalMatch(GOAL_NORMAL, zero), { angle: -Math.PI / 2 }, {}, {});
    for (let i = 0; i < 20; i++) m = run(dash(m, 0), 400);
    for (const s of m.strikers) {
      expect(s.x).toBeGreaterThanOrEqual(PLAYER_R);
      expect(s.x).toBeLessThanOrEqual(FIELD_W - PLAYER_R);
      expect(s.y).toBeGreaterThanOrEqual(PLAYER_R);
      expect(s.y).toBeLessThanOrEqual(FIELD_H - PLAYER_R);
    }
  });

  it("un joueur qui fonce sur le ballon le pousse devant lui", () => {
    const m = arrange(
      createGoalMatch(GOAL_NORMAL, zero),
      { x: 3.5, y: 3.4, angle: Math.PI / 2 },
      { x: 1, y: 8 },
      { x: 3.5, y: 4.4 },
    );
    const after = run(dash(m, 0), 300);
    expect(after.ball.y).toBeGreaterThan(4.4);
    expect(after.ball.vy).toBeGreaterThan(3);
  });
});

describe("But dans le tunnel : buts et rebonds", () => {
  const away = (m: GoalMatch) => arrange(m, { x: 1, y: 5 }, { x: 6, y: 5 }, {});

  it("le ballon entre dans le but d'Or (en haut) : Cyan marque, puis tout est figé jusqu'au coup d'envoi", () => {
    const m = arrange(away(createGoalMatch(GOAL_NORMAL, zero)), {}, {}, { x: FIELD_W / 2, y: 0.8, vy: -6 });
    const after = run(m, 600);
    expect(after.goalBy).toBe(1);
    expect(after.score).toEqual([0, 1]);
    expect(after.goals[0]?.by).toBe(1);
    expect(stepGoal(after, 16)).toBe(after);
    expect(dash(after, 0)).toBe(after);
  });

  it("le ballon entre dans le but de Cyan (en bas) : Or marque", () => {
    const m = arrange(away(createGoalMatch(GOAL_NORMAL, zero)), {}, {}, { x: FIELD_W / 2, y: FIELD_H - 0.8, vy: 6 });
    const after = run(m, 600);
    expect(after.goalBy).toBe(0);
    expect(after.score).toEqual([1, 0]);
  });

  it("à côté du but, le ballon rebondit sur la ligne de fond : pas de but", () => {
    const m = arrange(away(createGoalMatch(GOAL_NORMAL, zero)), {}, {}, { x: 0.8, y: 0.8, vy: -6 });
    const after = run(m, 300);
    expect(after.goalBy).toBeNull();
    expect(after.ball.y).toBeGreaterThanOrEqual(BALL_R);
    expect(after.ball.vy).toBeGreaterThan(0);
  });

  it("une vraie action : Or fonce sur le ballon et marque dans le but de Cyan", () => {
    const m = arrange(
      createGoalMatch(GOAL_NORMAL, zero),
      { x: FIELD_W / 2, y: 3.6, angle: Math.PI / 2 },
      { x: 1, y: 8 },
      {},
    );
    let s = dash(m, 0);
    for (let t = 0; t < 4000 && s.goalBy === null; t += 16) s = stepGoal(s, 16);
    expect(s.goalBy).toBe(0);
  });
});

describe("But dans le tunnel : fin du match", () => {
  it("le premier à 3 buts gagne ; plus de coup d'envoi ensuite", () => {
    const m = arrange(
      { ...createGoalMatch(GOAL_NORMAL, zero), score: [2, 1] as const },
      { x: 1, y: 5 },
      { x: 6, y: 5 },
      { x: FIELD_W / 2, y: FIELD_H - 0.8, vy: 6 },
    );
    const after = run(m, 600);
    expect(after.score).toEqual([3, 1]);
    expect(after.result).toBe(0);
    expect(kickoff(after, zero)).toBe(after);
  });

  it("au bout de 2 minutes : le plus de buts gagne, sinon égalité", () => {
    const base = { ...createGoalMatch(GOAL_NORMAL, zero), elapsedMs: MATCH_MS - 20 };
    const tie = run({ ...base, score: [1, 1] as const }, 32);
    expect(tie.result).toBe("tie");
    expect(timeLeftMs(tie)).toBe(0);
    expect(run({ ...base, score: [1, 2] as const }, 32).result).toBe(1);
    expect(run({ ...base, score: [0, 0] as const }, 32).result).toBe("tie");
  });

  it("un match joué au hasard reste cohérent et se termine (3 buts ou 2 minutes)", () => {
    const rng = seeded(42);
    let m = createGoalMatch(GOAL_NORMAL, rng);
    for (let t = 0; t < MATCH_MS + 20_000 && m.result === null; t += 16) {
      if (m.goalBy !== null) m = kickoff(m, rng);
      if (rng() < 0.03) m = dash(m, 0);
      if (rng() < 0.03) m = dash(m, 1);
      m = stepGoal(m, 16);
      const { x, y } = m.ball;
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(BALL_R - 1e-9);
      expect(x).toBeLessThanOrEqual(FIELD_W - BALL_R + 1e-9);
      expect(y).toBeGreaterThanOrEqual(-GOAL_DEPTH);
      expect(y).toBeLessThanOrEqual(FIELD_H + GOAL_DEPTH);
    }
    expect(m.result).not.toBeNull();
  });

  it("même tirage et mêmes appuis : même match", () => {
    const play = () => {
      let m = createGoalMatch(GOAL_NORMAL, seeded(7));
      for (let i = 0; i < 300; i++) {
        if (i % 40 === 0) m = dash(m, 0);
        if (i % 55 === 0) m = dash(m, 1);
        m = stepGoal(m, 16);
      }
      return m;
    };
    expect(play()).toEqual(play());
  });
});

describe("But dans le tunnel : scores", () => {
  const meta = {
    labels: ["But dans le tunnel · Or", "But dans le tunnel · Cyan"] as const,
    durationMs: 61_000,
    lang: "fr" as const,
    createdAt: 1,
    newId: (() => {
      let n = 0;
      return () => `id-${++n}`;
    })(),
  };

  it("rien tant que le match n'est pas fini", () => {
    expect(goalScoreEntries(createGoalMatch(GOAL_NORMAL, zero), meta)).toEqual([]);
  });

  it("un score par joueur, game party : ses buts sur le total des buts du match", () => {
    const done = { ...createGoalMatch(GOAL_NORMAL, zero), score: [3, 1] as const, result: 0 as const };
    const entries = goalScoreEntries(done, meta);
    expect(entries).toHaveLength(2);
    expect(entries.map((e) => e.game)).toEqual(["party", "party"]);
    expect(entries.map((e) => [e.label, e.score, e.correct, e.total])).toEqual([
      ["But dans le tunnel · Or", 3, 3, 4],
      ["But dans le tunnel · Cyan", 1, 1, 4],
    ]);
  });
});
