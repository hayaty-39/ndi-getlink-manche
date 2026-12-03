import { useEffect, useRef, useState } from "react";
import type { AppServices } from "../../shared/contracts";
import { ensureMuseumMessages } from "./museum.messages";

export interface JourneyLauncherProps {
  services: AppServices;
  /** Appelé quand l'ouverture du portail est finie (l'intégration navigue vers #/journey). */
  onLaunch(): void;
}

/** Anneaux du portail : rayon et motif de pointillés (trait doré 1,5 px). */
const RINGS = [
  { r: 46, dash: "3 9" },
  { r: 78, dash: "60 12 4 12" },
  { r: 110, dash: "1 6" },
  { r: 142, dash: "150 20 10 20" },
] as const;

/** Durée de l'ouverture : doit rester égale à --dur-base (400 ms) dans MuseumHome.css. */
const OPEN_MS = 400;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Suit document.hidden pour mettre l'animation continue en pause (DESIGN §6). */
function useDocumentHidden(): boolean {
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return hidden;
}

/**
 * Lanceur de la traversée (HA-2) : portail doré en perspective + bouton « Vivre la traversée ».
 * Au clic, les anneaux s'écartent (400 ms) puis onLaunch() ; immédiat si prefers-reduced-motion.
 */
export function JourneyLauncher({ services, onLaunch }: JourneyLauncherProps) {
  const { language } = services;
  ensureMuseumMessages(language);
  const t = (key: string) => language.t(key);

  const hidden = useDocumentHidden();
  const [opening, setOpening] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  const launch = () => {
    if (opening) return;
    if (prefersReducedMotion()) {
      onLaunch();
      return;
    }
    setOpening(true);
    timer.current = setTimeout(onLaunch, OPEN_MS);
  };

  return (
    <div className="ms-launcher" data-opening={opening ? "true" : "false"}>
      <div className="ms-portal" data-paused={hidden ? "true" : "false"} aria-hidden="true">
        <div className="ms-portal__halo" />
        <svg className="ms-portal__svg" viewBox="0 0 320 320" focusable="false">
          {RINGS.map((ring, i) => (
            <g key={ring.r} className={`ms-portal__ring ms-portal__ring--${i + 1}`}>
              <circle cx="160" cy="160" r={ring.r} strokeDasharray={ring.dash} />
            </g>
          ))}
          <circle className="ms-portal__core" cx="160" cy="160" r="7" />
        </svg>
      </div>
      <button type="button" className="ms-btn ms-btn--primary" onClick={launch} disabled={opening}>
        {t("museum.launcher.cta")}
        <svg className="ms-btn__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
      <p className="ms-launcher__hint">{t("museum.launcher.hint")}</p>
    </div>
  );
}
