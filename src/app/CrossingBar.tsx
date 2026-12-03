import type { CSSProperties } from "react";
import type { AppServices } from "../shared/contracts";
import { useJourney } from "./hooks";
import "./CrossingBar.css";

/**
 * Barre de traversée (brief v2-4) : pendant la traversée, sur toutes les pages, une ligne
 * Folkestone → Calais où la navette avance. On sait toujours où on est et on revient en un clic.
 */
export function CrossingBar({ services }: { services: AppServices }) {
  const { t } = services.language;
  const snap = useJourney(services);
  if (snap.state === "idle" || snap.state === "completed") return null;

  const progress = snap.durationMs > 0 ? Math.min(1, snap.elapsedMs / snap.durationMs) : 0;
  const percent = Math.round(progress * 100);

  return (
    <a
      className="xbar"
      href="#/journey"
      data-state={snap.state}
      style={{ "--xbar-p": progress } as CSSProperties}
      aria-label={t("app.bar.label", { phase: t(`app.bar.${snap.state}`), percent })}
    >
      <span className="xbar__end">Folkestone</span>
      <span className="xbar__track" aria-hidden="true">
        <span className="xbar__fill" />
        <span className="xbar__train">
          <svg viewBox="0 0 32 14" width="32" height="14" focusable="false">
            <path d="M2 11V5.5C2 3.6 3.6 2 5.5 2H24c3 0 6 3.5 6 7v2H2z" />
            <path className="xbar__window" d="M7 5h5v3H7zM14 5h5v3h-5z" />
          </svg>
        </span>
      </span>
      <span className="xbar__end">Calais</span>
      <span className="xbar__phase">{t(`app.bar.${snap.state}`)}</span>
    </a>
  );
}
