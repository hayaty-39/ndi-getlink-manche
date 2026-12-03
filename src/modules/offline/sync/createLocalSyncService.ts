/**
 * SyncService, étape ME-4 : la FILE est réelle et persistante (store `syncQueue`,
 * conservée après rechargement), mais l'ENVOI n'existe pas encore (ME-5 : POST /api/sync).
 *
 * Donc flush() échoue toujours, honnêtement : rien n'est retiré de la file, lastError est
 * renseigné. Jamais de faux succès (ARCHITECTURE §6.4). ME-5 remplacera flush().
 */
import type { SyncItem, SyncResult, SyncService, SyncStatus } from "../../../shared/contracts";
import { createEmitter } from "../../../shared/utils/emitter";
import type { SyncQueueBackend } from "./queueBackend";

export const SYNC_NOT_AVAILABLE = "sync endpoint not available yet (ME-5): queue kept on device";

export interface LocalSyncServiceOptions {
  backend: SyncQueueBackend;
  /** Injectables pour les tests. */
  newId?: () => string;
  now?: () => number;
}

export interface LocalSyncService extends SyncService {
  /** Résout quand le nombre d'éléments en attente a été relu depuis IndexedDB. */
  ready: Promise<void>;
  /** Lecture de la file (outils de dev et ME-5). */
  getQueue(): Promise<SyncItem[]>;
}

export function createLocalSyncService(options: LocalSyncServiceOptions): LocalSyncService {
  const { backend } = options;
  const newId = options.newId ?? (() => crypto.randomUUID());
  const now = options.now ?? (() => Date.now());
  const emitter = createEmitter<SyncStatus>();
  let status: SyncStatus = { pending: 0, syncing: false, lastSyncAt: null, lastError: null };

  const update = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch };
    emitter.emit(status);
  };
  const refreshPending = async () => update({ pending: await backend.count() });

  // Au démarrage : relit ce qui attendait déjà (avant le rechargement).
  const ready = refreshPending().catch((err: unknown) => {
    update({ lastError: `sync queue unreadable: ${err instanceof Error ? err.message : String(err)}` });
  });

  return {
    ready,

    async enqueue(item) {
      const full: SyncItem = {
        id: newId(),
        kind: item.kind,
        payload: structuredClone(item.payload),
        createdAt: now(),
      };
      await backend.add(full);
      await refreshPending();
    },

    async flush(): Promise<SyncResult> {
      await refreshPending();
      update({ lastError: SYNC_NOT_AVAILABLE });
      return { ok: false, sent: 0, acknowledged: [], error: SYNC_NOT_AVAILABLE };
    },

    getStatus: () => status,
    subscribe: emitter.subscribe,

    async getQueue() {
      return (await backend.getAll()).sort((a, b) => a.createdAt - b.createdAt);
    },
  };
}
