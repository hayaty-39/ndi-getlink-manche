import { useSyncExternalStore } from "react";
import type { AppServices } from "../shared/contracts";
import { Icon } from "../shared/components";
import { navigate } from "../app/router";
import { formatTourClock, startOfStep, tourTotalMs } from "./juryTour";
import { juryTourFor, type JuryTour } from "./juryTourController";
import "./JuryTourBar.css";

/** Abonnement React à la visite guidée (partagée entre #/demo et la carte flottante). */
export function useJuryTour(services: AppServices): { tour: JuryTour; snapshot: ReturnType<JuryTour["getSnapshot"]> } {
  const tour = juryTourFor(services, navigate);
  const snapshot = useSyncExternalStore(tour.subscribe, tour.getSnapshot);
  return { tour, snapshot };
}

/**
 * Carte flottante du mode jury (HA-14, brief v2-10), visible sur toutes les pages pendant la démo :
 * l'étape, une phrase à lire au jury, la ligne de progression, et Pause / Précédent / Suivant / Quitter.
 * `raised` : au-dessus de la barre du bas (téléphone), sauf pendant la traversée plein écran.
 */
export function JuryTourBar({ services, raised }: { services: AppServices; raised: boolean }) {
  const { t } = services.language;
  const { tour, snapshot } = useJuryTour(services);
  if (!snapshot.running) return null;

  const { steps } = tour;
  const step = steps[snapshot.index];
  if (!step) return null;
  const total = tourTotalMs(steps);
  const last = snapshot.index === steps.length - 1;

  return (
    <aside className="tour" data-raised={raised ? "true" : "false"} aria-label={t("app.tour.label")}>
      <p className="tour__meta">
        <span className="tour__badge">{t("app.tour.badge")}</span>
        <span>{t("app.tour.count", { n: snapshot.index + 1, total: steps.length })}</span>
        <span className="tour__clock" aria-hidden="true">
          {formatTourClock(startOfStep(steps, snapshot.index))} / {formatTourClock(total)}
        </span>
      </p>

      {/* La phrase change à chaque étape : glisse doucement et est lue par les lecteurs d'écran. */}
      <div className="tour__text" role="status">
        <div key={snapshot.run} className="tour__text-in">
          <p className="tour__title">{t(`app.tour.${step.id}.title`)}</p>
          <p className="tour__say">{t(`app.tour.${step.id}.say`)}</p>
        </div>
      </div>

      <span className="tour__track" aria-hidden="true">
        <span
          key={snapshot.run}
          className="tour__fill"
          data-paused={snapshot.paused ? "true" : "false"}
          style={{ animationDuration: `${step.ms}ms` }}
        />
      </span>

      <div className="tour__controls">
        <button
          type="button"
          className="tour__btn"
          onClick={tour.prev}
          disabled={snapshot.index === 0}
          aria-label={t("app.tour.prev")}
        >
          <Icon name="chevron-left" />
        </button>
        <button
          type="button"
          className="tour__btn tour__btn--main"
          onClick={snapshot.paused ? tour.resume : tour.pause}
        >
          <Icon name={snapshot.paused ? "play" : "pause"} />
          {t(snapshot.paused ? "app.tour.resume" : "app.tour.pause")}
        </button>
        <button
          type="button"
          className="tour__btn"
          onClick={tour.next}
          aria-label={last ? t("app.tour.quit") : t("app.tour.next")}
        >
          <Icon name="chevron-right" />
        </button>
        <button type="button" className="tour__btn tour__btn--quit" onClick={tour.stop} aria-label={t("app.tour.quit")}>
          <Icon name="close" />
        </button>
      </div>
    </aside>
  );
}
