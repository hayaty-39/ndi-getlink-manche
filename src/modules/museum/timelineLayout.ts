import type { Category, TimelineEntry } from "../../shared/contracts";

/** Repères de la catégorie choisie (toutes si `cat` est absent). */
export function filterEntries(entries: readonly TimelineEntry[], cat?: Category): TimelineEntry[] {
  return cat ? entries.filter((e) => e.category === cat) : [...entries];
}

/** Années distinctes, triées. */
export function yearsOf(entries: readonly TimelineEntry[]): number[] {
  return [...new Set(entries.map((e) => e.year))].sort((a, b) => a - b);
}

/** L'année voulue si elle existe, sinon la plus proche (la plus ancienne à égalité), sinon la première. */
export function pickYear(years: readonly number[], wanted?: number): number | null {
  if (years.length === 0) return null;
  if (wanted === undefined) return years[0] ?? null;
  let best = years[0] ?? null;
  for (const y of years) {
    if (best === null || Math.abs(y - wanted) < Math.abs(best - wanted)) best = y;
  }
  return best;
}

/**
 * Position de chaque année sur le fil, entre 0 et 1.
 * Proportionnelle à la vraie distance dans le temps, mais avec un écart minimal (`minGap`)
 * pour que deux années voisines (2006 et 2007) restent cliquables séparément.
 */
export function layoutPositions(
  years: readonly number[],
  start: number,
  end: number,
  minGap: number,
): Map<number, number> {
  const span = Math.max(end - start, 1);
  const raw = years.map((y) => (y - start) / span);
  const spaced: number[] = [];
  raw.forEach((p, i) => {
    const prev = spaced[i - 1];
    spaced.push(prev === undefined ? p : Math.max(p, prev + minGap));
  });
  const first = spaced[0] ?? 0;
  const last = spaced[spaced.length - 1] ?? 1;
  const width = last - first;
  return new Map(
    years.map((y, i) => [y, width > 0 ? ((spaced[i] ?? 0) - first) / width : 0.5]),
  );
}

/**
 * Position de la frontière réel / projection : entre la dernière année ≤ `after`
 * et la première année > `after`. null si toutes les années sont du même côté.
 */
export function frontierPosition(
  years: readonly number[],
  positions: ReadonlyMap<number, number>,
  after: number,
): number | null {
  const lastReal = [...years].reverse().find((y) => y <= after);
  const firstProjection = years.find((y) => y > after);
  if (lastReal === undefined || firstProjection === undefined) return null;
  const a = positions.get(lastReal);
  const b = positions.get(firstProjection);
  if (a === undefined || b === undefined) return null;
  return (a + b) / 2;
}

/* ---------- Machine à remonter le temps (HA-12) ---------- */

/** L'année de la liste la plus proche d'une position continue (cadran qu'on fait tourner). */
export function nearestYear(years: readonly number[], pos: number): number | null {
  return pickYear(years, pos);
}

/** Année voisine dans la liste : dir = -1 (avant) ou +1 (après) ; reste sur place aux bouts. */
export function stepYear(years: readonly number[], current: number, dir: -1 | 1): number {
  const i = years.indexOf(current);
  if (i === -1) return pickYear(years, current) ?? current;
  return years[Math.min(years.length - 1, Math.max(0, i + dir))] ?? current;
}

/** Position continue du cadran après un glissement de `dx` pixels, bornée à [start, end]. */
export function dragPosition(origin: number, dx: number, pxPerYear: number, start: number, end: number): number {
  return Math.min(end, Math.max(start, origin - dx / pxPerYear));
}

/** Chiffres d'une année pour le compteur (« 2015 » → [2, 0, 1, 5]). */
export function digitsOf(year: number): number[] {
  return String(Math.round(year)).padStart(4, "0").split("").map(Number);
}
