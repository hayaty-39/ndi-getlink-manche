import { useEffect, useRef, useState } from "react";
import type { AppServices } from "../shared/contracts";
import { useConnection, usePageHidden, useReducedMotion } from "./hooks";
import { LightTunnel } from "./LightTunnel";
import "./PortalIntro.css";

const YEAR_FROM = 2006;
const YEAR_TO = 2046;
const COUNT_MS = 1600;
const WARP_MS = 900;

/** Compteur d'années 2006 → 2046 (ralentit à la fin) ; immédiat si mouvement réduit. */
function useYearCounter(reduced: boolean): number {
  const [year, setYear] = useState(reduced ? YEAR_TO : YEAR_FROM);
  useEffect(() => {
    if (reduced) {
      setYear(YEAR_TO);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / COUNT_MS);
      const eased = 1 - Math.pow(1 - p, 3);
      setYear(Math.round(YEAR_FROM + (YEAR_TO - YEAR_FROM) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);
  return year;
}

export interface PortalIntroProps {
  services: AppServices;
  /** Appelé à la fin du saut : l'application est révélée. */
  onEnter(): void;
}

/**
 * Page d'entrée « portail » (brief v2-1) : un tunnel de lumière fonce vers le visiteur, l'année défile
 * de 2006 à 2046, une phrase et un seul bouton. Au clic : saut (tout accélère, flash), puis le musée.
 * Le message s'adapte : hors ligne, il dit que tout est prêt quand même.
 */
export function PortalIntro({ services, onEnter }: PortalIntroProps) {
  const { t } = services.language;
  const reduced = useReducedMotion();
  const hidden = usePageHidden();
  const connection = useConnection(services);
  const year = useYearCounter(reduced);
  const [warping, setWarping] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => buttonRef.current?.focus(), []);

  const enter = () => {
    if (warping) return;
    setWarping(true);
    window.setTimeout(onEnter, reduced ? 150 : WARP_MS);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const offline = connection !== "online";

  return (
    <div
      className="intro"
      data-phase={warping ? "warp" : "idle"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
      aria-describedby="intro-lead"
    >
      <LightTunnel speed={reduced ? "still" : warping ? "warp" : "cruise"} paused={hidden} />

      <div className="intro__content">
        <p className="intro__eyebrow">{t("app.intro.eyebrow")}</p>
        <p className="intro__year" aria-hidden="true">
          {year}
        </p>
        <h1 id="intro-title" className="intro__title">
          {t("app.intro.title1")}
          <br />
          <em>{t("app.intro.title2")}</em>
        </h1>
        <p id="intro-lead" className="intro__lead">
          {t("app.intro.lead")}
        </p>
        <button ref={buttonRef} type="button" className="intro__cta" onClick={enter}>
          <span className="intro__cta-ring" aria-hidden="true" />
          {t("app.intro.cta")}
        </button>
        <p className="intro__facts" data-offline={offline ? "true" : "false"} role="status">
          {offline ? t("app.intro.offline") : t("app.intro.facts")}
        </p>
      </div>

      <div className="intro__flash" aria-hidden="true" />
    </div>
  );
}
