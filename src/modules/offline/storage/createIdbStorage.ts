/**
 * StorageService réel (ME-1) : le SEUL système de sauvegarde de l'application.
 *
 * Règle d'ARCHITECTURE §3.4 / §6.4 : écriture locale D'ABORD, puis mise en file
 * automatique dans le SyncService (les modules n'appellent jamais sync.enqueue).
 * Si l'écriture locale échoue, rien n'est mis en file et l'erreur remonte à l'appelant.
 * Si la mise en file échoue, l'écriture locale est conservée et l'erreur remonte aussi :
 * on ne cache jamais un échec.
 */
import type {
  Preferences,
  ProgressData,
  ScoreEntry,
  StorageService,
  SyncService,
} from "../../../shared/contracts";
import { createIdbBackend, type StorageBackend } from "./backend";
import {
  isScoreEntry,
  mergePreferences,
  mergeProgress,
  normalizePreferences,
  normalizeProgress,
  selectScores,
} from "./normalize";

export interface IdbStorageOptions {
  /** File de synchronisation alimentée après chaque écriture de progression ou de score. */
  sync: Pick<SyncService, "enqueue">;
  /** Par défaut : IndexedDB "timeportal". Injectable pour les tests. */
  backend?: StorageBackend;
}

export function createIdbStorage(options: IdbStorageOptions): StorageService {
  const { sync } = options;
  const backend = options.backend ?? createIdbBackend();

  // Les écritures sont exécutées l'une après l'autre : l'ordre des éléments mis en file
  // suit l'ordre des appels, et un échec n'empêche pas les écritures suivantes.
  let writes: Promise<unknown> = Promise.resolve();
  const serialize = <T>(task: () => Promise<T>): Promise<T> => {
    const run = writes.then(task, task);
    writes = run.catch(() => undefined);
    return run;
  };

  return {
    async getProgress(): Promise<ProgressData> {
      return normalizeProgress(await backend.readProgress());
    },

    updateProgress(patch) {
      return serialize(async () => {
        const saved = await backend.updateProgress((current) => mergeProgress(current, patch));
        await sync.enqueue({ kind: "progress", payload: structuredClone(saved) });
        return structuredClone(saved);
      });
    },

    addScore(entry) {
      return serialize(async () => {
        if (!isScoreEntry(entry)) throw new TypeError("storage.addScore: invalid ScoreEntry");
        const copy = structuredClone(entry);
        await backend.putScore(copy);
        await sync.enqueue({ kind: "score", payload: structuredClone(copy) });
      });
    },

    async getScores(game?: ScoreEntry["game"]): Promise<ScoreEntry[]> {
      return selectScores(await backend.readScores(), game);
    },

    async getPreferences(): Promise<Preferences> {
      return normalizePreferences(await backend.readPreferences());
    },

    setPreferences(patch) {
      // Préférences : locales seulement, non synchronisées (SyncKind = "progress" | "score").
      return serialize(async () => {
        await backend.updatePreferences((current) => mergePreferences(current, patch));
      });
    },
  };
}
