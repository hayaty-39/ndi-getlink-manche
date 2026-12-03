import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { MuseumHome } from "../modules/museum";
import "./MuseumHomeRoute.css";

/**
 * Route #/ (HA-2) : accueil du musée, le lanceur mène à #/journey.
 * HA-14 : un lien discret vers le mode jury (#/demo), en bas de page.
 */
export function MuseumHomeRoute({ services }: { services: AppServices }) {
  return (
    <>
      <MuseumHome services={services} onStartJourney={() => navigate({ name: "journey" })} />
      <p className="home-demo">
        <a className="home-demo__link" href="#/demo">
          {services.language.t("app.tour.homeLink")}
        </a>
      </p>
    </>
  );
}
