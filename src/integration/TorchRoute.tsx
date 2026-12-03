import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { TorchHunt } from "../modules/games";

/** Route #/torch (HA-15) : Lampe torche de Meymate (ME-7). « Quitter » ramène aux jeux. */
export function TorchRoute({ services }: { services: AppServices }) {
  return <TorchHunt services={services} onExit={() => navigate({ name: "play" })} />;
}
