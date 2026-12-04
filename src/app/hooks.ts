import { useEffect, useState } from "react";
import type { AppServices, ConnectionState, JourneySnapshot, SyncStatus } from "../shared/contracts";

/*
 * Tous les hooks de service suivent la même règle : s'abonner, PUIS relire la valeur courante.
 * Sans la relecture, une notification émise entre le premier rendu et l'abonnement est perdue
 * (HA-16 : sans serveur, la sonde /api/health échoue en 10 ms, avant l'abonnement ; la balise
 * restait « En ligne » pour toujours, car le service ne notifie qu'au CHANGEMENT d'état).
 */

/** Langue courante (re-rend à chaque changement). */
export function useLang(services: AppServices) {
  const [lang, setLang] = useState(services.language.getLang());
  useEffect(() => {
    const unsubscribe = services.language.subscribe(setLang);
    setLang(services.language.getLang());
    return unsubscribe;
  }, [services]);
  return lang;
}

/**
 * État de la connexion (online / degraded / offline).
 * Re-rend à CHAQUE notification, même si l'état ne change pas : début ou fin d'une simulation
 * avec le même état (ex. réel hors ligne → simulé hors ligne) doit mettre à jour le badge « Simulation ».
 */
export function useConnection(services: AppServices): ConnectionState {
  const [snapshot, setSnapshot] = useState(() => ({ state: services.network.getState() }));
  useEffect(() => {
    const unsubscribe = services.network.subscribe((state) => setSnapshot({ state }));
    const now = services.network.getState();
    setSnapshot((s) => (s.state === now ? s : { state: now }));
    return unsubscribe;
  }, [services]);
  return snapshot.state;
}

/** État de la file de synchronisation. */
export function useSyncStatus(services: AppServices): SyncStatus {
  const [status, setStatus] = useState(services.sync.getStatus());
  useEffect(() => {
    const unsubscribe = services.sync.subscribe(setStatus);
    setStatus(services.sync.getStatus());
    return unsubscribe;
  }, [services]);
  return status;
}

/** Instantané de la traversée (état, temps écoulé, étape). */
export function useJourney(services: AppServices): JourneySnapshot {
  const [snap, setSnap] = useState(services.journey.getSnapshot());
  useEffect(() => {
    const unsubscribe = services.journey.subscribe(setSnap);
    setSnap(services.journey.getSnapshot());
    return unsubscribe;
  }, [services]);
  return snap;
}

const REDUCED = "(prefers-reduced-motion: reduce)";

/** true si l'utilisateur demande moins de mouvement ; suit les changements. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches);
  useEffect(() => {
    const query = window.matchMedia(REDUCED);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** true quand l'onglet est caché (pour mettre les animations continues en pause). */
export function usePageHidden(): boolean {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return hidden;
}

/** true quand la media query correspond ; suit les changements (rotation, redimensionnement). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}
