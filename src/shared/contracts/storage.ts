import type { Lang } from "./common";

export interface ProgressData {
  completedExhibitions: string[];
  solvedRiddles: string[];
  quizScore: number;
  lastVisitedPage: string;
  badges: string[];
  treasurePoints: number;
  hintsUsed: Record<string, number>;   // riddleId → nb d'indices utilisés
}

export interface ScoreEntry {
  id: string;                           // uuid généré par l'appelant
  game: "treasure" | "quiz" | "duel" | "torch" | "party";   // v2 : duel (ME-6), torch (ME-7, retiré quand #/party le remplace), party (ME-11)
  label: string;                        // ex. nom d'équipe
  score: number;
  correct: number;
  total: number;
  durationMs: number;
  lang: Lang;
  createdAt: number;
}

export interface Preferences { lang: Lang }

export interface StorageService {
  getProgress(): Promise<ProgressData>;
  updateProgress(patch: Partial<ProgressData>): Promise<ProgressData>;
  addScore(entry: ScoreEntry): Promise<void>;
  getScores(game?: ScoreEntry["game"]): Promise<ScoreEntry[]>;
  getPreferences(): Promise<Preferences>;
  setPreferences(patch: Partial<Preferences>): Promise<void>;
}
