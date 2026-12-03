/**
 * Logique pure de la détection réseau (ARCHITECTURE §6.3).
 */
import type { ConnectionState } from "../../../shared/contracts";

export const HEALTH_PATH = "/api/health";
export const PROBE_TIMEOUT_MS = 3_000;
export const DEGRADED_AFTER_MS = 1_500;
export const PROBE_INTERVAL_MS = 30_000;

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

/** Résultat d'une sonde -> état de connexion. */
export function classifyProbe(
  result: { reachable: false } | { reachable: true; elapsedMs: number },
  degradedAfterMs: number = DEGRADED_AFTER_MS,
): ConnectionState {
  if (!result.reachable) return "offline";
  return result.elapsedMs > degradedAfterMs ? "degraded" : "online";
}
