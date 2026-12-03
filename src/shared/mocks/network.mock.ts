import type { ConnectionState, NetworkService } from "../contracts";
import { createEmitter } from "../utils/emitter";

export interface MockNetworkService extends NetworkService {
  /** Pour les tests et le développement : force l'état. */
  setState(state: ConnectionState): void;
}

/** NetworkService factice : aucun appel réseau, l'état est réglé à la main. */
export function createMockNetwork(initial: ConnectionState = "online"): MockNetworkService {
  let state = initial;
  const emitter = createEmitter<ConnectionState>();
  return {
    getState: () => state,
    async probe() {
      return state;
    },
    subscribe: emitter.subscribe,
    setState(next) {
      if (next === state) return;
      state = next;
      emitter.emit(state);
    },
  };
}
