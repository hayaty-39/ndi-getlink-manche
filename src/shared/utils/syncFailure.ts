import type { SyncStatus } from "../contracts";

/**
 * Faut-il dire « Pas de réponse du serveur » ? (Carnet, retour du réseau.)
 * Seulement s'il reste quelque chose à envoyer : une file vide n'a rien perdu,
 * même si un ancien essai a échoué (demande de Meymate après T-14).
 */
export function syncFailureVisible(
  status: Pick<SyncStatus, "pending" | "syncing" | "lastError">,
  lastManualOk: boolean | null = null,
): boolean {
  if (status.syncing || status.pending === 0) return false;
  return lastManualOk === false || Boolean(status.lastError);
}
