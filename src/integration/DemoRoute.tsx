import type { AppServices, SimulatedState } from "../shared/contracts";
import { useConnection } from "../app/hooks";
import "./DemoRoute.css";

const CHOICES: { id: SimulatedState | null; key: string }[] = [
  { id: null, key: "real" },
  { id: "degraded", key: "degraded" },
  { id: "offline", key: "offline" },
];

/**
 * #/demo — première version du mode jury (HA-11) : simuler la coupure sans toucher au Wi-Fi.
 * La simulation est toujours affichée comme telle (badge « Simulation » dans l'en-tête).
 * HA-14 y ajoutera la visite guidée de 3 minutes.
 */
export function DemoRoute({ services }: { services: AppServices }) {
  const { t } = services.language;
  const { network } = services;
  const state = useConnection(services); // re-rend quand la simulation change
  const simulated = network.isSimulated();

  return (
    <div className="demo">
      <p className="demo__eyebrow">{t("app.demo.eyebrow")}</p>
      <h1 className="demo__title">{t("app.demo.title")}</h1>
      <p className="demo__lead">{t("app.demo.lead")}</p>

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
        {simulated ? t("app.demo.nowSimulated", { state: t(`app.net.short.${state}`) }) : t("app.demo.nowReal", { state: t(`app.net.short.${state}`) })}
      </p>
      <p className="demo__note">{t("app.demo.note")}</p>
    </div>
  );
}
