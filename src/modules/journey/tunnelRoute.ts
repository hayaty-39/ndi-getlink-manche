/**
 * Coupe du tunnel : où se trouve la navette pour une progression donnée (logique pure, testée).
 *
 * Trajet aller-retour (choix d'équipe du 03/12/2026, pour suivre l'ordre des 5 événements du défi) :
 * départ de Coquelles (côté français) → entrée du tunnel → arrivée à Folkestone (contrôle britannique)
 * → retour vers la France (retour côté français, puis pause en famille) → arrivée à Coquelles.
 *
 * `u` = position le long du trajet dessiné : 0 = terminal de Coquelles, 1 = terminal de Folkestone.
 * Schéma de principe : les distances ne sont pas à l'échelle.
 */

/** Points clés (progression → position), interpolés en ligne droite entre eux. */
export const ROUTE_KEYFRAMES: ReadonlyArray<readonly [progress: number, u: number]> = [
  [0, 0], // préparation au terminal de Coquelles
  [0.05, 0], // embarquement
  [0.15, 0.12], // remous : la navette approche de la côte
  [0.3, 0.2], // entrée du tunnel, côté français
  [0.5, 1], // arrivée à Folkestone : contrôle britannique
  [0.7, 0.5], // retour côté français (milieu du tunnel)
  [0.85, 0.3], // pause en famille, toujours sous la mer
  [1, 0], // arrivée à Coquelles
];

/** Position de la navette (0 → 1) pour une progression de la traversée (0 → 1). */
export function routePosition(progress: number): number {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  for (let i = 1; i < ROUTE_KEYFRAMES.length; i++) {
    const [p1, u1] = ROUTE_KEYFRAMES[i]!;
    const [p0, u0] = ROUTE_KEYFRAMES[i - 1]!;
    if (p <= p1) return p1 === p0 ? u1 : u0 + ((p - p0) / (p1 - p0)) * (u1 - u0);
  }
  return 0;
}

/** true sur le trajet retour (après le contrôle britannique) : la navette roule vers la France. */
export function isReturning(progress: number): boolean {
  return progress > 0.5;
}

/** Plus loin que la navette soit allée (sert à allumer le tunnel déjà parcouru). */
export function farthestPosition(progress: number): number {
  return progress >= 0.5 ? 1 : routePosition(progress);
}
