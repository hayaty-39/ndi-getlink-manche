import type {
  Preferences,
  ProgressData,
  ScoreEntry,
  StorageService,
  SyncService,
} from "../contracts";

export const EMPTY_PROGRESS: ProgressData = {
  completedExhibitions: [],
  solvedRiddles: [],
  quizScore: 0,
  lastVisitedPage: "/",
  badges: [],
  treasurePoints: 0,
  hintsUsed: {},
};

/**
 * StorageService en mémoire (perdu au rechargement).
 * Comme le vrai service, enfile dans `sync` (si fourni) après chaque écriture.
 */
export function createMockStorage(sync?: SyncService): StorageService {
  let progress: ProgressData = structuredClone(EMPTY_PROGRESS);
  let prefs: Preferences = { lang: "fr" };
  const scores: ScoreEntry[] = [];

  return {
    async getProgress() {
      return structuredClone(progress);
    },
    async updateProgress(patch) {
      progress = { ...progress, ...structuredClone(patch) };
      await sync?.enqueue({ kind: "progress", payload: structuredClone(progress) });
      return structuredClone(progress);
    },
    async addScore(entry) {
      scores.push(structuredClone(entry));
      await sync?.enqueue({ kind: "score", payload: structuredClone(entry) });
    },
    async getScores(game) {
      return structuredClone(game ? scores.filter((s) => s.game === game) : scores);
    },
    async getPreferences() {
      return { ...prefs };
    },
    async setPreferences(patch) {
      prefs = { ...prefs, ...patch };
    },
  };
}
