import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { MuseumHome } from "../modules/museum";

/** Route #/ (HA-2) : accueil du musée, le lanceur mène à #/journey. */
export function MuseumHomeRoute({ services }: { services: AppServices }) {
  return <MuseumHome services={services} onStartJourney={() => navigate({ name: "journey" })} />;
}
