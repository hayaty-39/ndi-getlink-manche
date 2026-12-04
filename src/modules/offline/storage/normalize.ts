/**
 * Logique pure du StorageService : valeurs par défaut, fusion, relecture tolérante.
 * Ce qui vient d'IndexedDB peut être absent (premier lancement) ou abîmé :
 * on ne fait jamais confiance à la forme stockée.
 */
import type { Lang, Preferences, ProgressData, ScoreEntry } from "../../../shared/contracts";

export function emptyProgress(): ProgressData {
  return {
    completedExhibitions: [],
    solvedRiddles: [],
    quizScore: 0,
    lastVisitedPage: "/",
    badges: [],
    treasurePoints: 0,
    hintsUsed: {},
  };
}

export const DEFAULT_PREFERENCES: Readonly<Preferences> = { lang: "fr" };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isLang = (v: unknown): v is Lang => v === "fr" || v === "en";

const finiteOr = (v: unknown, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

const stringList = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : [];

function hintsMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isRecord(v)) return out;
  for (const [id, n] of Object.entries(v)) {
    if (typeof n === "number" && Number.isInteger(n) && n >= 0) out[id] = n;
  }
  return out;
}

/** Relit une progression stockée ; tout champ manquant ou invalide reprend sa valeur par défaut. */
export function normalizeProgress(raw: unknown): ProgressData {
  const base = emptyProgress();
  if (!isRecord(raw)) return base;
  return {
    completedExhibitions: stringList(raw.completedExhibitions),
    solvedRiddles: stringList(raw.solvedRiddles),
    quizScore: finiteOr(raw.quizScore, base.quizScore),
    lastVisitedPage:
      typeof raw.lastVisitedPage === "string" ? raw.lastVisitedPage : base.lastVisitedPage,
    badges: stringList(raw.badges),
    treasurePoints: finiteOr(raw.treasurePoints, base.treasurePoints),
    hintsUsed: hintsMap(raw.hintsUsed),
  };
}

/**
 * Applique un patch partiel (remplacement champ par champ, comme le mock partagé).
 * Les champs `undefined` du patch sont ignorés ; le résultat est normalisé et ne partage
 * aucune référence avec le patch de l'appelant.
 */
export function mergeProgress(current: unknown, patch: Partial<ProgressData>): ProgressData {
  const defined = Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined),
  ) as Partial<ProgressData>;
  return normalizeProgress({ ...normalizeProgress(current), ...structuredClone(defined) });
}

export function normalizePreferences(raw: unknown): Preferences {
  if (isRecord(raw) && isLang(raw.lang)) return { lang: raw.lang };
  return { ...DEFAULT_PREFERENCES };
}

export function mergePreferences(current: unknown, patch: Partial<Preferences>): Preferences {
  const base = normalizePreferences(current);
  return isLang(patch.lang) ? { ...base, lang: patch.lang } : base;
}

/**
 * Jeux connus (contrat v2, ARCHITECTURE §9) : un score d'un autre jeu est ignoré à la relecture.
 * "party" : Fête dans le tunnel (ME-11, HA-17). La Lampe torche ("torch", ME-7) est retirée : ses anciens scores
 * restent sur l'appareil mais ne sont plus relus (ce qui permet de retirer "torch" du contrat).
 */
const GAMES: readonly ScoreEntry["game"][] = ["treasure", "quiz", "duel", "party"];
const isGame = (v: unknown): v is ScoreEntry["game"] => GAMES.some((g) => g === v);

/** Vérifie qu'une entrée relue a bien la forme d'un ScoreEntry. */
export function isScoreEntry(v: unknown): v is ScoreEntry {
  return (
    isRecord(v) &&
    typeof v.id === "string" &&
    isGame(v.game) &&
    typeof v.label === "string" &&
    typeof v.score === "number" &&
    typeof v.correct === "number" &&
    typeof v.total === "number" &&
    typeof v.durationMs === "number" &&
    isLang(v.lang) &&
    typeof v.createdAt === "number"
  );
}

/** Scores valides, du plus ancien au plus récent, éventuellement filtrés par jeu. */
export function selectScores(raw: unknown[], game?: ScoreEntry["game"]): ScoreEntry[] {
  return raw
    .filter(isScoreEntry)
    .filter((s) => (game ? s.game === game : true))
    .sort((a, b) => a.createdAt - b.createdAt);
}
