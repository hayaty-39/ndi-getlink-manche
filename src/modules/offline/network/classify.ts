/**
 * Logique pure de la détection réseau (ARCHITECTURE §6.3).
 */
import type { ConnectionState } from "../../../shared/contracts";

export const HEALTH_PATH = "/api/health";
export const PROBE_TIMEOUT_MS = 3_000;
// 2,5 s : sur Vercel, /api/health répond déjà en ~1 s depuis l'Europe (fonction hors d'Europe, démarrage à froid).
// Avec 1,5 s, la balise affichait « Connexion faible » sur une bonne connexion. Reste sous PROBE_TIMEOUT_MS (3 s).
export const DEGRADED_AFTER_MS = 2_500;
export const PROBE_INTERVAL_MS = 30_000;
/** En mode dégradé (réel ou simulé), les sondes sont espacées pour ne pas charger un réseau déjà lent. */
export const DEGRADED_PROBE_INTERVAL_MS = 60_000;

/** Corps attendu de GET /api/health (voir api/health.ts). */
export interface HealthBody {
  ok: true;
  service: "timeportal";
  time: number;
}

/**
 * Une réponse ne compte comme « serveur joignable » que si c'est bien NOTRE endpoint :
 * statut 2xx ET corps JSON { ok: true, service: "timeportal" }.
 * Une page HTML de repli (SPA fallback, portail Wi-Fi captif) renvoie 200 mais n'est pas valide.
 */
export function isHealthBody(v: unknown): v is HealthBody {
  return (
    typeof v === "object" &&
    v !== null &&
    (v as Record<string, unknown>).ok === true &&
    (v as Record<string, unknown>).service === "timeportal"
  );
}

/**
 * Résultat d'une sonde.
 * - `timedOut` : aucune réponse avant PROBE_TIMEOUT_MS (la requête a été annulée par nous) ;
 * - `browserOnline` : navigator.onLine au moment de l'échec.
 */
export type ProbeResult =
  | { reachable: false; timedOut?: boolean; browserOnline?: boolean }
  | { reachable: true; elapsedMs: number };

/**
 * Résultat d'une sonde -> état de connexion.
 * Un timeout alors que le navigateur se dit connecté signifie « réseau lent », pas « pas de réseau » :
 * on classe "degraded" pour que la file de sync soit quand même tentée (Wi-Fi de salle lent).
 * Si l'envoi échoue, la file reste sur l'appareil : aucun faux succès (CLAUDE.md §8).
 * Une erreur immédiate (réseau coupé, statut ≠ 2xx, corps invalide) reste "offline".
 */
export function classifyProbe(result: ProbeResult, degradedAfterMs: number = DEGRADED_AFTER_MS): ConnectionState {
  if (!result.reachable) return result.timedOut === true && result.browserOnline === true ? "degraded" : "offline";
  return result.elapsedMs > degradedAfterMs ? "degraded" : "online";
}
