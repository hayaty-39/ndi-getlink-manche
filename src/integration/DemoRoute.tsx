import type { AppServices, SimulatedState } from "../shared/contracts";
import { Button } from "../shared/components";
import { useConnection } from "../app/hooks";
import { formatTourClock, tourTotalMs } from "./juryTour";
import { useJuryTour } from "./JuryTourBar";
import "./DemoRoute.css";

const CHOICES: { id: SimulatedState | null; key: string }[] = [
  { id: null, key: "real" },
  { id: "degraded", key: "degraded" },
  { id: "offline", key: "offline" },
];

/**
 * #/demo — le mode jury.
 * HA-14 : « Lancer la démo 3 min » fait visiter tout le site (carte flottante JuryTourBar).
 * HA-11 : simuler le réseau à la main. La simulation est toujours affichée comme telle (badge « Simulation »).
 */
export function DemoRoute({ services }: { services: AppServices }) {
  const { t } = services.language;
  const { network } = services;
  const state = useConnection(services); // re-rend quand la simulation change
  const simulated = network.isSimulated();
  const { tour, snapshot } = useJuryTour(services);

  return (
    <div className="demo">
      <p className="demo__eyebrow">{t("app.demo.eyebrow")}</p>
      <h1 className="demo__title">{t("app.demo.title")}</h1>
      <p className="demo__lead">{t("app.demo.lead")}</p>

      <div className="demo__launch">
        <Button icon="play" iconPosition="start" onClick={tour.start}>
          {t(snapshot.running ? "app.tour.restart" : "app.tour.start")}
        </Button>
        {snapshot.running && (
          <p className="demo__running" role="status">
            {t("app.tour.running")}
          </p>
        )}
      </div>

      <section className="demo__route" aria-labelledby="demo-route-title">
        <h2 id="demo-route-title" className="demo__h2">
          {t("app.tour.steps")} <span className="demo__total">{formatTourClock(tourTotalMs(tour.steps))}</span>
        </h2>
        <ol className="demo__steps">
          {tour.steps.map((step, i) => (
            <li
              key={step.id}
              className="demo__step"
              aria-current={snapshot.running && snapshot.index === i ? "step" : undefined}
            >
              <span className="demo__step-n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              {t(`app.tour.${step.id}.title`)}
            </li>
          ))}
        </ol>
      </section>

      <section className="demo__manual" aria-labelledby="demo-manual-title">
        <h2 id="demo-manual-title" className="demo__h2">
          {t("app.demo.manual")}
        </h2>
        <p className="demo__note">{t("app.demo.manualLead")}</p>
        <div className="demo__choices" role="group" aria-label={t("app.demo.group")}>
          {CHOICES.map((c) => {
            const active = c.id === null ? !simulated : simulated && state === c.id;
            return (
              <button
                key={c.key}
                type="button"
                className="demo__choice"
                aria-pressed={active}
                onClick={() => network.simulate(c.id)}
              >
                <span className="demo__dot" data-state={c.id ?? "real"} aria-hidden="true" />
                {t(`app.demo.${c.key}`)}
              </button>
            );
          })}
        </div>

        <p className="demo__now" role="status">
          {simulated
            ? t("app.demo.nowSimulated", { state: t(`app.net.short.${state}`) })
            : t("app.demo.nowReal", { state: t(`app.net.short.${state}`) })}
        </p>
        <p className="demo__note">{t("app.demo.note")}</p>
      </section>
    </div>
  );
}
