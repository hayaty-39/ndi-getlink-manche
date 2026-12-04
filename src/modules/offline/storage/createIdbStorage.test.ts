import { describe, expect, it } from "vitest";
import type { ScoreEntry, SyncItem, SyncService } from "../../../shared/contracts";
import { createMemoryBackend } from "./backend";
import { createIdbStorage } from "./createIdbStorage";
import { emptyProgress, mergeProgress, normalizePreferences, normalizeProgress } from "./normalize";

type Enqueued = Omit<SyncItem, "id" | "createdAt">;

function recordingSync(fail = false) {
  const items: Enqueued[] = [];
  const sync: Pick<SyncService, "enqueue"> = {
    async enqueue(item) {
      if (fail) throw new Error("queue unavailable");
      items.push(item);
    },
  };
  return { sync, items };
}

const score = (over: Partial<ScoreEntry> = {}): ScoreEntry => ({
  id: "s1",
  game: "quiz",
  label: "Équipe A",
  score: 80,
  correct: 4,
  total: 6,
  durationMs: 60_000,
  lang: "fr",
  createdAt: 1000,
  ...over,
});

describe("normalize", () => {
  it("renvoie la progression vide quand rien n'est stocké", () => {
    expect(normalizeProgress(undefined)).toEqual(emptyProgress());
  });

  it("répare une progression abîmée champ par champ", () => {
    const p = normalizeProgress({
      completedExhibitions: ["a", 3, "a", "b"],
      quizScore: "12",
      hintsUsed: { r1: 2, r2: -1, r3: 1.5 },
      lastVisitedPage: "#/rooms",
    });
    expect(p.completedExhibitions).toEqual(["a", "b"]);
    expect(p.quizScore).toBe(0);
    expect(p.hintsUsed).toEqual({ r1: 2 });
    expect(p.lastVisitedPage).toBe("#/rooms");
  });

  it("fusionne sans garder de référence au patch et ignore les undefined", () => {
    const badges = ["b1"];
    const merged = mergeProgress({ ...emptyProgress(), quizScore: 5 }, { badges, quizScore: undefined });
    badges.push("b2");
    expect(merged.badges).toEqual(["b1"]);
    expect(merged.quizScore).toBe(5);
  });

  it("préférences : français par défaut, langue invalide ignorée", () => {
    expect(normalizePreferences(undefined)).toEqual({ lang: "fr" });
    expect(normalizePreferences({ lang: "de" })).toEqual({ lang: "fr" });
    expect(normalizePreferences({ lang: "en" })).toEqual({ lang: "en" });
  });
});

describe("createIdbStorage", () => {
  it("écrit la progression puis la met en file avec l'état complet", async () => {
    const { sync, items } = recordingSync();
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });

    const saved = await storage.updateProgress({ solvedRiddles: ["r1"] });

    expect(saved.solvedRiddles).toEqual(["r1"]);
    expect(await storage.getProgress()).toEqual(saved);
    expect(items).toEqual([{ kind: "progress", payload: saved }]);
  });

  it("ne perd aucune mise à jour quand plusieurs arrivent en même temps", async () => {
    const { sync, items } = recordingSync();
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });

    await Promise.all([
      storage.updateProgress({ badges: ["b1"] }),
      storage.updateProgress({ treasurePoints: 80 }),
      storage.updateProgress({ lastVisitedPage: "#/hunt" }),
    ]);

    const p = await storage.getProgress();
    expect(p).toMatchObject({ badges: ["b1"], treasurePoints: 80, lastVisitedPage: "#/hunt" });
    expect(items).toHaveLength(3);
  });

  it("conserve les données d'un backend déjà rempli (équivalent d'un rechargement)", async () => {
    const backend = createMemoryBackend();
    const first = createIdbStorage({ sync: recordingSync().sync, backend });
    await first.updateProgress({ quizScore: 42 });
    await first.addScore(score());
    await first.setPreferences({ lang: "en" });

    const reloaded = createIdbStorage({ sync: recordingSync().sync, backend });
    expect((await reloaded.getProgress()).quizScore).toBe(42);
    expect(await reloaded.getScores()).toEqual([score()]);
    expect(await reloaded.getPreferences()).toEqual({ lang: "en" });
  });

  it("ajoute les scores, les filtre par jeu et les trie par date", async () => {
    const { sync, items } = recordingSync();
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });

    await storage.addScore(score({ id: "late", createdAt: 3000 }));
    await storage.addScore(score({ id: "hunt", game: "treasure", createdAt: 2000 }));
    await storage.addScore(score({ id: "early", createdAt: 1000 }));

    expect((await storage.getScores()).map((s) => s.id)).toEqual(["early", "hunt", "late"]);
    expect((await storage.getScores("quiz")).map((s) => s.id)).toEqual(["early", "late"]);
    expect(items.map((i) => i.kind)).toEqual(["score", "score", "score"]);
  });

  it("garde les scores du duel et les relit après coup", async () => {
    const { sync } = recordingSync();
    const backend = createMemoryBackend();
    const storage = createIdbStorage({ sync, backend });
    await storage.addScore(score({ id: "d", game: "duel", createdAt: 1 }));

    const reread = createIdbStorage({ sync, backend });
    expect((await reread.getScores()).map((s) => s.game)).toEqual(["duel"]);
    expect((await reread.getScores("duel")).map((s) => s.id)).toEqual(["d"]);
  });

  it("ignore à la relecture les anciens scores de la Lampe torche (jeu retiré), sans perdre les autres", async () => {
    // Score laissé sur l'appareil par l'ancienne version de l'application.
    const oldTorch: unknown = { ...score({ id: "t", createdAt: 1 }), game: "torch" };
    const backend = createMemoryBackend({ scores: [oldTorch, score({ id: "d", game: "duel", createdAt: 2 })] });
    const storage = createIdbStorage({ sync: recordingSync().sync, backend });

    expect((await storage.getScores()).map((s) => s.id)).toEqual(["d"]);
    expect((await storage.getScores("duel")).map((s) => s.id)).toEqual(["d"]);
  });

  it("garde les scores de la Fête dans le tunnel (party), les met en file et les relit après coup", async () => {
    const { sync, items } = recordingSync();
    const backend = createMemoryBackend();
    const storage = createIdbStorage({ sync, backend });
    await storage.addScore(score({ id: "p0", game: "party", label: "Mémoire du musée · Or", createdAt: 1 }));
    await storage.addScore(score({ id: "p1", game: "party", label: "Mémoire du musée · Cyan", createdAt: 2 }));

    const reread = createIdbStorage({ sync, backend });
    expect((await reread.getScores("party")).map((s) => s.id)).toEqual(["p0", "p1"]);
    expect(items.map((i) => i.kind)).toEqual(["score", "score"]);
  });

  it("rejette un score invalide sans rien écrire ni mettre en file", async () => {
    const { sync, items } = recordingSync();
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });
    const bad = { ...score(), game: "chess" } as unknown as ScoreEntry;

    await expect(storage.addScore(bad)).rejects.toThrow(TypeError);
    expect(await storage.getScores()).toEqual([]);
    expect(items).toEqual([]);
  });

  it("ignore les scores stockés corrompus à la lecture", async () => {
    const storage = createIdbStorage({
      sync: recordingSync().sync,
      backend: createMemoryBackend({ scores: [score(), { id: "x", game: "quiz" }] }),
    });
    expect(await storage.getScores()).toEqual([score()]);
  });

  it("ne met pas les préférences en file de synchronisation", async () => {
    const { sync, items } = recordingSync();
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });
    await storage.setPreferences({ lang: "en" });
    expect(items).toEqual([]);
  });

  it("si la mise en file échoue : l'erreur remonte, l'écriture locale reste", async () => {
    const backend = createMemoryBackend();
    const storage = createIdbStorage({ sync: recordingSync(true).sync, backend });

    await expect(storage.updateProgress({ quizScore: 7 })).rejects.toThrow("queue unavailable");
    expect((await storage.getProgress()).quizScore).toBe(7);
    // Une erreur ne bloque pas les écritures suivantes.
    await expect(storage.updateProgress({ quizScore: 8 })).rejects.toThrow();
    expect((await storage.getProgress()).quizScore).toBe(8);
  });

  it("si l'écriture locale échoue : rien n'est mis en file", async () => {
    const { sync, items } = recordingSync();
    const backend = createMemoryBackend();
    backend.updateProgress = async () => {
      throw new Error("QuotaExceededError");
    };
    const storage = createIdbStorage({ sync, backend });

    await expect(storage.updateProgress({ quizScore: 1 })).rejects.toThrow("QuotaExceededError");
    expect(items).toEqual([]);
  });
});
