import type {
  ConnectionState,
  NetworkService,
  NetworkSimulation,
  SimulatedState,
} from "../shared/contracts";
import { createEmitter } from "../shared/utils/emitter";

/**
 * Ajoute la simulation de démo (v2, HA-11) à un NetworkService réel, sans le modifier.
 * - simulé : getState() et probe() renvoient l'état simulé (aucune requête), les abonnés sont prévenus ;
 * - null : retour à l'état réel, les abonnés reçoivent l'état réel.
 * Si le service réel sait déjà simuler (ME-9, Meymate), on lui délègue : la file de sync l'entend aussi.
 * Limite tant que ME-9 n'est pas fait : la file de sync suit le réseau RÉEL (elle peut envoyer pendant une
 * coupure simulée). L'écran affiche toujours « Simulation ».
 */
export function withNetworkSimulation(
  real: NetworkService | (NetworkService & NetworkSimulation),
): NetworkService & NetworkSimulation {
  if ("simulate" in real && "isSimulated" in real) return real;

  let simulated: SimulatedState | null = null;
  const emitter = createEmitter<ConnectionState>();
  const current = (): ConnectionState => simulated ?? real.getState();

  real.subscribe((state) => {
    if (simulated === null) emitter.emit(state);
  });

  return {
    getState: current,
    probe: () => (simulated !== null ? Promise.resolve(simulated) : real.probe()),
    subscribe: emitter.subscribe,
    simulate(next) {
      if (next === simulated) return;
      simulated = next;
      emitter.emit(current());
    },
    isSimulated: () => simulated !== null,
  };
}
