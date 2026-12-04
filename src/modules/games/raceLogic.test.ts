import { describe, expect, it } from "vitest";
import {
  addRound,
  capsuleLift,
  createCourse,
  createMatch,
  createRound,
  FLIP_WINDOW_S,
  flipRunner,
  MAX_FRAME_MS,
  matchWinner,
  RACE_CALM,
  RACE_NORMAL,
  raceScoreEntries,
  raceWins,
  ROUND_LIMIT_MS,
  solidSegments,
  speedAt,
  speedAtDistance,
  stepRound,
  type Gap,
  type RaceMatch,
  type RacePlayer,
  type RaceRound,
  type RaceTuning,
  type RoundResult,
} from "./raceLogic";

/** Tirage reproductible (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Joueur parfait : change de paroi juste avant chaque trou de la paroi où roule sa capsule. */
function robot(round: RaceRound, player: RacePlayer): RaceRound {
  const runner = round.runners[player];
  if (runner.fellAt !== null || runner.flightLeftMs > 0) return round;
  const lead = speedAt(round.elapsedMs, round.tuning) * 0.06 + 0.3;
  const next = round.course.find((g) => g.surface === runner.surface && g.end > round.distance);
  return next && next.start - round.distance <= lead ? flipRunner(round, player) : round;
}

/** Joue la manche jusqu'au bout : `players` sont les joueurs tenus par le robot (les autres n'appuient jamais). */
function playOut(round: RaceRound, players: readonly RacePlayer[], dtMs = 16): RaceRound {
  let r = round;
  for (let i = 0; i < 20_000 && r.result === null; i++) {
    for (const p of players) r = robot(r, p);
    r = stepRound(r, dtMs);
  }
  return r;
}

const matchOf = (...results: RoundResult[]): RaceMatch => ({ rounds: results.map((result) => ({ result, distance: 100 })) });

describe("parcours", () => {
  it("commence au sol après un élan, trous triés et jamais l'un sur l'autre", () => {
    for (const tuning of [RACE_NORMAL, RACE_CALM]) {
      const course = createCourse(tuning, seeded(11));
      expect(course[0]?.surface).toBe("floor");
      expect(course[0]?.start).toBeGreaterThanOrEqual(tuning.startSpeed * 2);
      for (let i = 1; i < course.length; i++) {
        const prev = course[i - 1] as Gap;
        const gap = course[i] as Gap;
        expect(gap.end).toBeGreaterThan(gap.start);
        expect(gap.start).toBeGreaterThan(prev.end);
      }
    }
  });

  it("laisse toujours le temps de changer de paroi quand le trou suivant l'exige", () => {
    const tuning = RACE_NORMAL;
    const course = createCourse(tuning, seeded(5));
    const minS = FLIP_WINDOW_S - tuning.flightMs / 1000;
    let switches = 0;
    for (let i = 1; i < course.length; i++) {
      const prev = course[i - 1] as Gap;
      const gap = course[i] as Gap;
      if (gap.surface === prev.surface) continue;
      switches++;
      expect(gap.start - prev.end).toBeGreaterThanOrEqual(speedAtDistance(prev.end, tuning) * minS - 1e-9);
    }
    expect(switches).toBeGreaterThan(20);
  });

  it("est toujours faisable : un joueur parfait tient jusqu'à la limite de temps (plusieurs tirages, deux réglages)", () => {
    const cases: [RaceTuning, number][] = [
      [RACE_NORMAL, 16],
      [RACE_CALM, 33],
    ];
    for (const [tuning, dt] of cases) {
      for (let seed = 1; seed <= 6; seed++) {
        const end = playOut(createRound(createCourse(tuning, seeded(seed)), tuning), [0, 1], dt);
        expect(end.result, `graine ${seed}`).toBe("tie");
        expect(end.elapsedMs).toBeGreaterThanOrEqual(ROUND_LIMIT_MS);
        expect(end.runners.every((r) => r.fellAt === null)).toBe(true);
      }
    }
  });
});

describe("manche", () => {
  const course = createCourse(RACE_NORMAL, seeded(3));
  const first = course[0] as Gap;

  it("la capsule qui ne change jamais de paroi tombe dans le premier trou ; l'autre gagne", () => {
    const end = playOut(createRound(course, RACE_NORMAL), [1]);
    expect(end.result).toBe(1);
    expect(end.runners[0].fellAt).toBeGreaterThanOrEqual(first.start);
    expect(end.runners[0].fellAt).toBeLessThan(first.end);
    expect(end.runners[1].fellAt).toBeNull();
  });

  it("deux capsules qui tombent au même endroit : manche nulle", () => {
    const end = playOut(createRound(course, RACE_NORMAL), []);
    expect(end.result).toBe("tie");
    expect(end.runners[0].fellAt).toBe(first.start);
    expect(end.runners[1].fellAt).toBe(first.start);
  });

  it("un appui pendant le vol, après une chute ou après la manche ne fait rien", () => {
    const flying = flipRunner(createRound(course, RACE_NORMAL), 0);
    expect(flying.runners[0]).toEqual({ surface: "ceiling", flightLeftMs: RACE_NORMAL.flightMs, fellAt: null });
    expect(flipRunner(flying, 0)).toBe(flying);
    const end = playOut(createRound(course, RACE_NORMAL), [1]);
    expect(flipRunner(end, 0)).toBe(end);
    expect(flipRunner(end, 1)).toBe(end);
  });

  it("se poser sur un trou fait tomber, au point de contact", () => {
    const holes: Gap[] = [{ start: 1, end: 3, surface: "ceiling" }];
    let round = flipRunner(createRound(holes, RACE_NORMAL), 0);
    while (round.result === null) round = stepRound(round, 16);
    // 220 ms de vol à 6 m/s : contact vers 1,32 m, au milieu du trou du plafond.
    expect(round.runners[0].fellAt).toBeGreaterThan(1.3);
    expect(round.runners[0].fellAt).toBeLessThan(1.4);
    expect(round.result).toBe(1);
  });

  it("en vol, la capsule passe au-dessus d'un trou de la paroi visée sans tomber", () => {
    const holes: Gap[] = [
      { start: 0.3, end: 1.2, surface: "ceiling" },
      { start: 2, end: 3, surface: "floor" },
    ];
    let round = flipRunner(createRound(holes, RACE_NORMAL), 0);
    while (round.result === null) round = stepRound(round, 16);
    // Elle se pose au plafond vers 1,32 m, après le trou ; l'autre, restée au sol, tombe à 2 m.
    expect(round.runners[0]).toEqual({ surface: "ceiling", flightLeftMs: 0, fellAt: null });
    expect(round.runners[1].fellAt).toBe(2);
    expect(round.result).toBe(0);
  });

  it("une image très longue (onglet caché) ne compte que MAX_FRAME_MS", () => {
    expect(stepRound(createRound(course, RACE_NORMAL), 10_000).elapsedMs).toBe(MAX_FRAME_MS);
  });

  it("la vitesse augmente puis plafonne ; même vitesse en temps et en distance", () => {
    expect(speedAt(0, RACE_NORMAL)).toBe(6);
    expect(speedAt(10_000, RACE_NORMAL)).toBeCloseTo(8);
    expect(speedAt(10_000_000, RACE_NORMAL)).toBe(13);
    // 10 s à accélération constante : 6·10 + 0,2·10²/2 = 70 m.
    expect(speedAtDistance(70, RACE_NORMAL)).toBeCloseTo(8);
    expect(RACE_CALM.maxSpeed).toBeLessThan(RACE_NORMAL.maxSpeed);
  });
});

describe("dessin", () => {
  it("hauteur de la capsule : 0 au sol, 1 au plafond, à mi-chemin au milieu du vol", () => {
    const t = RACE_NORMAL;
    expect(capsuleLift({ surface: "floor", flightLeftMs: 0, fellAt: null }, t)).toBe(0);
    expect(capsuleLift({ surface: "ceiling", flightLeftMs: 0, fellAt: null }, t)).toBe(1);
    expect(capsuleLift({ surface: "ceiling", flightLeftMs: t.flightMs / 2, fellAt: null }, t)).toBeCloseTo(0.5);
    expect(capsuleLift({ surface: "floor", flightLeftMs: t.flightMs, fellAt: null }, t)).toBe(1);
  });

  it("parois pleines visibles : ce qui reste entre les trous", () => {
    const holes: Gap[] = [
      { start: 1, end: 2, surface: "floor" },
      { start: 3, end: 4, surface: "ceiling" },
      { start: 5, end: 6, surface: "floor" },
    ];
    expect(solidSegments(holes, "floor", 0, 8)).toEqual([
      [0, 1],
      [2, 5],
      [6, 8],
    ]);
    expect(solidSegments(holes, "ceiling", 0, 8)).toEqual([
      [0, 3],
      [4, 8],
    ]);
    expect(solidSegments(holes, "floor", 1.5, 8)).toEqual([
      [2, 5],
      [6, 8],
    ]);
  });
});

describe("course au meilleur des manches", () => {
  it("deux manches gagnées remportent la course ; les manches nulles ne comptent pas", () => {
    expect(matchWinner(createMatch())).toBeNull();
    expect(matchWinner(matchOf(0, 1))).toBeNull();
    expect(matchWinner(matchOf(0, 1, 0))).toBe(0);
    expect(matchWinner(matchOf(1, "tie", 1))).toBe(1);
    expect(raceWins(matchOf(1, "tie", 1))).toEqual([0, 2]);
  });

  it("après 5 manches, le plus de manches gagnées l'emporte, sinon égalité", () => {
    expect(matchWinner(matchOf(0, "tie", "tie", "tie", "tie"))).toBe(0);
    expect(matchWinner(matchOf("tie", 0, "tie", 1, "tie"))).toBe("tie");
  });

  it("une manche en cours n'est pas ajoutée ; une manche finie garde son gagnant et sa distance", () => {
    const course = createCourse(RACE_NORMAL, seeded(3));
    const running = createRound(course, RACE_NORMAL);
    expect(addRound(createMatch(), running).rounds).toHaveLength(0);
    const end = playOut(running, [1]);
    const match = addRound(createMatch(), end);
    expect(match.rounds).toEqual([{ result: 1, distance: Math.round(end.distance) }]);
  });

  it("un score par joueur (game « party »), seulement à la fin de la course", () => {
    let n = 0;
    const meta = {
      labels: ["Course sous la Manche · Or", "Course sous la Manche · Cyan"] as const,
      durationMs: 42_000,
      lang: "fr" as const,
      createdAt: 7,
      newId: () => `id-${n++}`,
    };
    expect(raceScoreEntries(matchOf(0, 1), meta)).toEqual([]);
    expect(raceScoreEntries(matchOf(0, "tie", 1, 1), meta)).toEqual([
      { id: "id-0", game: "party", label: "Course sous la Manche · Or", score: 1, correct: 1, total: 4, durationMs: 42_000, lang: "fr", createdAt: 7 },
      { id: "id-1", game: "party", label: "Course sous la Manche · Cyan", score: 2, correct: 2, total: 4, durationMs: 42_000, lang: "fr", createdAt: 7 },
    ]);
  });
});
