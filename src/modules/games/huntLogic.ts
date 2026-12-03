/**
 * Logique pure de la chasse au trésor (OU-3). Aucune sauvegarde ici : chaque action
 * renvoie un patch de ProgressData, que l'écran passe à StorageService.updateProgress.
 * Les points viennent de scoring.ts (OU-2) : 100 − 20 par indice, minimum 20.
 */
import type { ProgressData } from "../../shared/contracts";
import { treasureRiddles, type SourcedRiddle } from "../../content/games";
import { riddlePoints, treasureTotal } from "./scoring";

export const MAX_HINTS = 3;
export const HUNT_BADGE_PREFIX = "hunt:";
export const SECRET_BADGE = `${HUNT_BADGE_PREFIX}secret`;
export const badgeIdFor = (riddleId: string) => `${HUNT_BADGE_PREFIX}${riddleId}`;

const ORDERED: readonly SourcedRiddle[] = [...treasureRiddles].sort((a, b) => a.order - b.order);
const HUNT_IDS = new Set(ORDERED.map((r) => r.id));

type HuntProgress = Pick<ProgressData, "solvedRiddles" | "hintsUsed" | "badges" | "treasurePoints">;

export interface HuntView {
  riddles: readonly SourcedRiddle[];
  solved: ReadonlySet<string>;
  /** Énigme à jouer, ou null quand tout est résolu. */
  current: SourcedRiddle | null;
  currentIndex: number;
  hintsUsed: number;
  /** Points que rapporterait l'énigme en cours avec les indices déjà dévoilés. */
  potentialPoints: number;
  totalPoints: number;
  finished: boolean;
}

export function huntView(progress: HuntProgress): HuntView {
  const solved = new Set(progress.solvedRiddles.filter((id) => HUNT_IDS.has(id)));
  const currentIndex = ORDERED.findIndex((r) => !solved.has(r.id));
  const current = currentIndex === -1 ? null : (ORDERED[currentIndex] ?? null);
  const hintsUsed = current ? Math.min(MAX_HINTS, progress.hintsUsed[current.id] ?? 0) : 0;
  return {
    riddles: ORDERED,
    solved,
    current,
    currentIndex: currentIndex === -1 ? ORDERED.length : currentIndex,
    hintsUsed,
    potentialPoints: riddlePoints(hintsUsed),
    totalPoints: treasureTotal([...solved], progress.hintsUsed),
    finished: current === null,
  };
}

export function isCorrect(riddle: SourcedRiddle, choiceIndex: number): boolean {
  return riddle.correctIndex === choiceIndex;
}

/** Dévoile l'indice suivant de l'énigme ; null si impossible (déjà 3, ou énigme résolue). */
export function revealHint(progress: HuntProgress, riddleId: string): Pick<ProgressData, "hintsUsed"> | null {
  if (!HUNT_IDS.has(riddleId) || progress.solvedRiddles.includes(riddleId)) return null;
  const used = progress.hintsUsed[riddleId] ?? 0;
  if (used >= MAX_HINTS) return null;
  return { hintsUsed: { ...progress.hintsUsed, [riddleId]: used + 1 } };
}

/** Marque l'énigme comme résolue : badge, points recalculés, et badge secret à la dernière. */
export function solveRiddle(
  progress: HuntProgress,
  riddleId: string,
): Pick<ProgressData, "solvedRiddles" | "badges" | "treasurePoints"> | null {
  if (!HUNT_IDS.has(riddleId) || progress.solvedRiddles.includes(riddleId)) return null;
  const solvedRiddles = [...progress.solvedRiddles, riddleId];
  const badges = new Set([...progress.badges, badgeIdFor(riddleId)]);
  const allSolved = ORDERED.every((r) => solvedRiddles.includes(r.id));
  if (allSolved) badges.add(SECRET_BADGE);
  const huntSolved = solvedRiddles.filter((id) => HUNT_IDS.has(id));
  return { solvedRiddles, badges: [...badges], treasurePoints: treasureTotal(huntSolved, progress.hintsUsed) };
}

/** Recommencer : efface uniquement ce qui appartient à la chasse (le reste de la progression est gardé). */
export function resetHunt(progress: HuntProgress): Pick<ProgressData, "solvedRiddles" | "hintsUsed" | "badges" | "treasurePoints"> {
  const hintsUsed = Object.fromEntries(Object.entries(progress.hintsUsed).filter(([id]) => !HUNT_IDS.has(id)));
  return {
    solvedRiddles: progress.solvedRiddles.filter((id) => !HUNT_IDS.has(id)),
    hintsUsed,
    badges: progress.badges.filter((b) => !b.startsWith(HUNT_BADGE_PREFIX)),
    treasurePoints: 0,
  };
}

/** Points rapportés par une énigme résolue (pour l'affichage). */
export function pointsFor(progress: HuntProgress, riddleId: string): number {
  return riddlePoints(progress.hintsUsed[riddleId] ?? 0);
}
