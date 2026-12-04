import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { PartyGames } from "../modules/games";

/** Route #/party (HA-17) : Fête dans le tunnel de Meymate (ME-11), qui remplace la Lampe torche. « Quitter » ramène aux jeux. */
export function PartyRoute({ services }: { services: AppServices }) {
  return <PartyGames services={services} onExit={() => navigate({ name: "play" })} />;
}
