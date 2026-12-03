/**
 * Base IndexedDB "timeportal" (ARCHITECTURE §6.2).
 * Seul endroit du projet qui ouvre IndexedDB (CLAUDE.md §4).
 *
 * | Store     | Clé                | Contenu     |
 * |-----------|--------------------|-------------|
 * | progress  | "main" (hors ligne)| ProgressData|
 * | scores    | id (keyPath)       | ScoreEntry  |
 * | syncQueue | id (keyPath)       | SyncItem    |
 * | prefs     | "main" (hors ligne)| Preferences |
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Preferences, ProgressData, ScoreEntry, SyncItem } from "../../shared/contracts";

export const DB_NAME = "timeportal";
export const DB_VERSION = 1;
export const MAIN_KEY = "main";

export interface TimePortalDB extends DBSchema {
  progress: { key: string; value: ProgressData };
  scores: { key: string; value: ScoreEntry };
  syncQueue: { key: string; value: SyncItem };
  prefs: { key: string; value: Preferences };
}

export type TimePortalDatabase = IDBPDatabase<TimePortalDB>;

/**
 * Ouverture paresseuse et partagée : storage et file de sync utilisent la même connexion.
 * Un échec d'ouverture (navigation privée, IndexedDB bloqué) est retenté au prochain appel.
 */
export function createDbOpener(name: string = DB_NAME): () => Promise<TimePortalDatabase> {
  let pending: Promise<TimePortalDatabase> | null = null;
  return () => {
    pending ??= openTimePortalDB(name).catch((err: unknown) => {
      pending = null;
      throw err;
    });
    return pending;
  };
}

export function openTimePortalDB(name: string = DB_NAME): Promise<TimePortalDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable in this environment"));
  }
  return openDB<TimePortalDB>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      // Version 1 : création des 4 stores. Les futures versions ajoutent leurs étapes ici.
      if (oldVersion < 1) {
        db.createObjectStore("progress");
        db.createObjectStore("scores", { keyPath: "id" });
        db.createObjectStore("syncQueue", { keyPath: "id" });
        db.createObjectStore("prefs");
      }
    },
  });
}
