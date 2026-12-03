import type { OfflineService, OfflineStatus } from "../contracts";
import { createEmitter } from "../utils/emitter";

/**
 * OfflineService factice : ne vérifie rien, donc ne passe JAMAIS à "ready".
 * prepare() renvoie "error" pour ne pas laisser croire que le hors ligne est prêt.
 */
export function createMockOffline(): OfflineService {
  let status: OfflineStatus = { state: "idle", cachedAt: null };
  const emitter = createEmitter<OfflineStatus>();
  return {
    getStatus: () => status,
    async prepare() {
      status = { state: "error", cachedAt: null, error: "mock: offline readiness not verified" };
      emitter.emit(status);
      return status;
    },
    subscribe: emitter.subscribe,
  };
}
