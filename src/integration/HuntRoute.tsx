import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { TreasureHunt } from "../modules/games";

/** Route #/hunt (HA-7) : chasse au trésor (OU-3). « Quitter » ramène à l'accueil. */
export function HuntRoute({ services }: { services: AppServices }) {
  return <TreasureHunt services={services} onExit={() => navigate({ name: "home" })} />;
}
