/**
 * Le musée qui s'éclaire (HA-13, DESIGN §5.4) : la lumière d'une salle suit les fiches vues.
 * 0 = dans le noir · 1 = une relique rallumée · 2 = la moitié ou plus · 3 = salle illuminée (tout vu).
 */
export type LightLevel = 0 | 1 | 2 | 3;

export function lightLevel(seen: number, total: number): LightLevel {
  if (total <= 0 || seen <= 0) return 0;
  if (seen >= total) return 3;
  return seen * 2 >= total ? 2 : 1;
}

/** Nombre de fiches vues parmi celles d'une salle (les identifiants inconnus sont ignorés). */
export function seenIn(ids: readonly string[], seen: ReadonlySet<string>): number {
  return ids.filter((id) => seen.has(id)).length;
}
