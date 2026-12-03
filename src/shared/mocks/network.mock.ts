import type { ConnectionState, NetworkService, NetworkSimulation, SimulatedState } from "../contracts";
import { createEmitter } from "../utils/emitter";

export interface MockNetworkService extends NetworkService, NetworkSimulation {
  /** Pour les tests et le développement : force l'état. */
  setState(state: ConnectionState): void;
}

/** NetworkService factice : aucun appel réseau, l'état est réglé à la main. */
export function createMockNetwork(initial: ConnectionState = "online"): MockNetworkService {
  let state = initial;
  let simulated: SimulatedState | null = null;
  const emitter = createEmitter<ConnectionState>();
  const current = () => simulated ?? state;
  return {
    getState: current,
    async probe() {
      return current();
    },
    subscribe: emitter.subscribe,
    setState(next) {
      if (next === state) return;
      state = next;
      if (!simulated) emitter.emit(state);
    },
    simulate(next) {
      simulated = next;
      emitter.emit(current());
    },
    isSimulated: () => simulated !== null,
  };
}
