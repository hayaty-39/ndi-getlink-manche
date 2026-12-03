/**
 * Accès bas niveau aux stores `progress`, `scores` et `prefs`.
 * Deux implémentations : IndexedDB (réelle) et mémoire (tests Vitest uniquement,
 * Node n'ayant pas d'IndexedDB).
 */
import type { Preferences, ProgressData, ScoreEntry } from "../../../shared/contracts";
import { MAIN_KEY, openTimePortalDB, type TimePortalDatabase } from "../db";

export interface StorageBackend {
  readProgress(): Promise<unknown>;
  /** Lecture + écriture dans UNE transaction : deux mises à jour rapides ne s'écrasent pas. */
  updateProgress(next: (current: unknown) => ProgressData): Promise<ProgressData>;
  putScore(entry: ScoreEntry): Promise<void>;
  readScores(): Promise<unknown[]>;
  readPreferences(): Promise<unknown>;
  updatePreferences(next: (current: unknown) => Preferences): Promise<Preferences>;
}

/** Backend IndexedDB. La base est ouverte au premier usage ; un échec d'ouverture est retenté au suivant. */
export function createIdbBackend(
  open: () => Promise<TimePortalDatabase> = () => openTimePortalDB(),
): StorageBackend {
  let dbPromise: Promise<TimePortalDatabase> | null = null;
  const db = () => {
    dbPromise ??= open().catch((err: unknown) => {
      dbPromise = null;
      throw err;
    });
    return dbPromise;
  };

  return {
    async readProgress() {
      return (await db()).get("progress", MAIN_KEY);
    },
    async updateProgress(next) {
      const tx = (await db()).transaction("progress", "readwrite");
      const value = next(await tx.store.get(MAIN_KEY));
      await tx.store.put(value, MAIN_KEY);
      await tx.done;
      return value;
    },
    async putScore(entry) {
      await (await db()).put("scores", entry);
    },
    async readScores() {
      return (await db()).getAll("scores");
    },
    async readPreferences() {
      return (await db()).get("prefs", MAIN_KEY);
    },
    async updatePreferences(next) {
      const tx = (await db()).transaction("prefs", "readwrite");
      const value = next(await tx.store.get(MAIN_KEY));
      await tx.store.put(value, MAIN_KEY);
      await tx.done;
      return value;
    },
  };
}

/** Backend en mémoire, pour les tests de logique. Copie les valeurs comme le ferait IndexedDB. */
export function createMemoryBackend(initial: {
  progress?: unknown;
  scores?: unknown[];
  prefs?: unknown;
} = {}): StorageBackend {
  let progress: unknown = structuredClone(initial.progress);
  let prefs: unknown = structuredClone(initial.prefs);
  const scores = new Map<string, unknown>();
  (initial.scores ?? []).forEach((s, i) => {
    const id = typeof s === "object" && s !== null && "id" in s ? String(s.id) : `raw-${i}`;
    scores.set(id, structuredClone(s));
  });

  return {
    async readProgress() {
      return structuredClone(progress);
    },
    async updateProgress(next) {
      const value = next(structuredClone(progress));
      progress = structuredClone(value);
      return value;
    },
    async putScore(entry) {
      scores.set(entry.id, structuredClone(entry));
    },
    async readScores() {
      return [...scores.values()].map((s) => structuredClone(s));
    },
    async readPreferences() {
      return structuredClone(prefs);
    },
    async updatePreferences(next) {
      const value = next(structuredClone(prefs));
      prefs = structuredClone(value);
      return value;
    },
  };
}
