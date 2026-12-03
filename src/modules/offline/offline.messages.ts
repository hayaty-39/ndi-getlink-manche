/**
 * Textes du module offline, enregistrés sous le namespace "offline" par createOfflineServices.
 * Clés disponibles pour l'interface (ex. language.t("offline.network.offline")) :
 *   offline.network.{online|offline|degraded}
 *   offline.status.{idle|preparing|ready|error}
 *   offline.sync.{nothingPending|pending|syncing|error|received}   (pending utilise {count})
 *   « received » = confirmé par le serveur ; on ne dit jamais « enregistré définitivement » (D-1).
 * Ton : le hors ligne n'est jamais une panne (DESIGN §2, §5.6).
 */
export const offlineMessages = {
  fr: {
    "network.online": "En ligne",
    "network.offline": "Hors ligne : tout reste disponible",
    "network.degraded": "Connexion faible : tout reste disponible",
    "status.idle": "Mode hors ligne pas encore vérifié",
    "status.preparing": "Préparation du mode hors ligne…",
    "status.ready": "Prêt pour le hors ligne",
    "status.error": "Mode hors ligne non vérifié : gardez la connexion un instant",
    "sync.nothingPending": "Rien en attente de synchronisation",
    "sync.pending": "En attente de synchronisation : {count}",
    "sync.syncing": "Synchronisation en cours…",
    "sync.error": "Synchronisation impossible pour l'instant : vos données restent sur cet appareil",
    "sync.received": "Reçu par le serveur",
  },
  en: {
    "network.online": "Online",
    "network.offline": "Offline: everything is still available",
    "network.degraded": "Weak connection: everything is still available",
    "status.idle": "Offline mode not checked yet",
    "status.preparing": "Preparing offline mode…",
    "status.ready": "Ready for offline",
    "status.error": "Offline mode not verified: stay connected for a moment",
    "sync.nothingPending": "Nothing waiting to sync",
    "sync.pending": "Waiting to sync: {count}",
    "sync.syncing": "Syncing…",
    "sync.error": "Sync not possible right now: your data stays on this device",
    "sync.received": "Received by the server",
  },
} satisfies { fr: Record<string, string>; en: Record<string, string> };
