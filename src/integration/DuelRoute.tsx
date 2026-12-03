import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { FaceOffDuel } from "../modules/games";

/** Route #/duel (HA-15) : Duel face à face de Meymate (ME-6). « Quitter » ramène aux jeux. */
export function DuelRoute({ services }: { services: AppServices }) {
  return <FaceOffDuel services={services} onExit={() => navigate({ name: "play" })} />;
}
