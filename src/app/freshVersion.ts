/**
 * Version fraîche (HA-16, constaté sur Vercel le 04/12) : une personne déjà venue voit d'abord l'ANCIENNE
 * version, servie par l'ancien Service Worker, pendant que le nouveau s'installe en arrière-plan.
 * Quand le nouveau prend la main (`controllerchange`), on recharge UNE fois, mais seulement si c'est
 * sans gêne : pendant la page d'entrée, ou dans les premières secondes. Sinon, la nouvelle version
 * s'affichera simplement à la prochaine ouverture : on ne coupe jamais quelqu'un en pleine visite ou en plein jeu.
 */

/** Après ce délai, on ne recharge plus, même si l'on est encore sur la page d'entrée. */
export const FRESH_RELOAD_WINDOW_MS = 10_000;

export interface ReloadContext {
  /** La page était déjà contrôlée par un Service Worker au chargement (sinon : première visite). */
  hadController: boolean;
  /** Le visiteur est encore sur la page d'entrée (il n'a rien commencé). */
  onIntro: boolean;
  /** Temps écoulé depuis le chargement de la page. */
  sinceLoadMs: number;
  /** Un rechargement a déjà été demandé par cette page. */
  alreadyReloaded: boolean;
}

/** Faut-il recharger maintenant que le nouveau Service Worker a pris la main ? (logique pure, testée) */
export function shouldReloadForFreshVersion(c: ReloadContext): boolean {
  if (!c.hadController || c.alreadyReloaded) return false;
  return c.onIntro || c.sinceLoadMs < FRESH_RELOAD_WINDOW_MS;
}

/**
 * Branche l'écoute. `isOnIntro` est lu au moment du changement. Renvoie de quoi se désabonner.
 * Sans Service Worker (npm run dev, vieux navigateur) : ne fait rien.
 */
export function watchFreshVersion(isOnIntro: () => boolean): () => void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return () => undefined;
  const sw = navigator.serviceWorker;
  const hadController = sw.controller !== null;
  let reloaded = false;
  const onChange = () => {
    const go = shouldReloadForFreshVersion({
      hadController,
      onIntro: isOnIntro(),
      sinceLoadMs: performance.now(),
      alreadyReloaded: reloaded,
    });
    if (!go) return;
    reloaded = true;
    window.location.reload();
  };
  sw.addEventListener("controllerchange", onChange);
  return () => sw.removeEventListener("controllerchange", onChange);
}
