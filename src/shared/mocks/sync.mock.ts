import type { SyncItem, SyncResult, SyncService, SyncStatus } from "../contracts";
import { createEmitter } from "../utils/emitter";

export interface MockSyncService extends SyncService {
  /** Lecture de la file, pour les tests. */
  getQueue(): SyncItem[];
}

/**
 * SyncService factice : file en mémoire.
 * Aucun serveur : flush() ÉCHOUE toujours et la file est conservée (jamais de faux succès).
 */
export function createMockSync(): MockSyncService {
  const queue: SyncItem[] = [];
  let status: SyncStatus = { pending: 0, syncing: false, lastSyncAt: null, lastError: null };
  const emitter = createEmitter<SyncStatus>();

  const update = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch, pending: queue.length };
    emitter.emit(status);
  };

  return {
    async enqueue(item) {
      queue.push({ ...item, id: crypto.randomUUID(), createdAt: Date.now() });
      update({});
    },
    async flush(): Promise<SyncResult> {
      const error = "mock: no server, queue kept";
      update({ lastError: error });
      return { ok: false, sent: 0, acknowledged: [], error };
    },
    getStatus: () => status,
    subscribe: emitter.subscribe,
    getQueue: () => queue.map((i) => ({ ...i })),
  };
}
