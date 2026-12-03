import type { AppServices } from "../shared/contracts";
import { ButtonLink } from "../shared/components";
import "./ComingSoonRoute.css";

/**
 * Place réservée pour un jeu v2 pas encore fusionné (HA-11) : #/duel (ME-6) et #/torch (ME-7).
 * Remplacée par le vrai composant de Meymate en HA-15. Pas de lien vers ces routes avant.
 */
export function ComingSoonRoute({ services, game }: { services: AppServices; game: "duel" | "torch" }) {
  const { t } = services.language;
  return (
    <div className="soon">
      <p className="soon__eyebrow">{t("app.soon.eyebrow")}</p>
      <h1 className="soon__title">{t(`app.soon.${game}`)}</h1>
      <p className="soon__lead">{t(`app.soon.${game}Lead`)}</p>
      <ButtonLink href="#/play" variant="secondary" icon="arrow-left" iconPosition="start">
        {t("app.soon.back")}
      </ButtonLink>
    </div>
  );
}
