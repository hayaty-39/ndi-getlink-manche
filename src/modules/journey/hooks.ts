import { useEffect, useState, useSyncExternalStore } from "react";
import type { Unsubscribe } from "../../shared/contracts";

/**
 * Lit la valeur courante d'un service (getX + subscribe) et re-rend à chaque changement.
 * `subscribe` et `get` doivent être stables (useCallback) ou liés au service.
 */
export function useServiceValue<T>(
  subscribe: (onChange: () => void) => Unsubscribe,
  get: () => T,
): T {
  return useSyncExternalStore(subscribe, get, get);
}

/** true quand l'onglet est caché : sert à mettre en pause l'animation continue. */
export function useDocumentHidden(): boolean {
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return hidden;
}

/** true quand <html data-theme="dark"> (TUNNEL_ENTRY) ; suit les changements via MutationObserver. */
export function useDarkTheme(): boolean {
  const read = () => typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";
  const [dark, setDark] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setDark(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    setDark(read());
    return () => observer.disconnect();
  }, []);
  return dark;
}

/** true quand l'utilisateur demande moins de mouvement (prefers-reduced-motion) ; suit les changements. */
export function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  const [reduced, setReduced] = useState(read);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(query);
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reduced;
}
