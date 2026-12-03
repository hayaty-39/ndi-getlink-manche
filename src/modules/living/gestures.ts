/** KH-8 — logique pure des gestes du Living Museum (testée dans gestures.test.ts). */

/** Rotation maximale de la relique, vers la gauche ou la droite (degrés). */
export const MAX_TILT = 35;
/** Durée d'appui pour réveiller une relique (ms). */
export const HOLD_MS = 800;
/** Un appui sur une flèche du clavier tourne la relique de ce nombre de degrés. */
export const KEY_STEP = 10;
/** En dessous de ce déplacement (px), le doigt « maintient » ; au-delà, il « fait tourner ». */
export const DRAG_THRESHOLD = 8;

export function clampTilt(tilt: number): number {
  return Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt));
}

/** Rotation pendant un glisser : traverser toute la largeur de la relique fait un demi-tour complet (90°), borné à ±MAX_TILT. */
export function tiltFromDrag(startTilt: number, dx: number, width: number): number {
  if (width <= 0) return clampTilt(startTilt);
  return clampTilt(startTilt + (dx / width) * 90);
}

/** Rotation au clavier : une flèche = KEY_STEP degrés, bornée. */
export function stepTilt(tilt: number, direction: -1 | 1): number {
  return clampTilt(tilt + direction * KEY_STEP);
}

/** Première phrase d'un texte du musée (ce que la relique « raconte »). Rien n'est inventé : c'est un extrait. */
export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = /^.*?[.!?](?=\s|$)/s.exec(trimmed);
  return (match ? match[0] : trimmed).trim();
}
