import { useEffect, useRef, useState } from "react";
import type { AppServices } from "../../shared/contracts";
import { Button, PortalRings } from "../../shared/components";
import { ensureMuseumMessages } from "./museum.messages";

export interface JourneyLauncherProps {
  services: AppServices;
  /** Appelé quand l'ouverture du portail est finie (l'intégration navigue vers #/journey). */
  onLaunch(): void;
}

/** Durée de l'ouverture : doit rester égale à --dur-base (400 ms), utilisée par PortalRings. */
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
    <div className="ms-launcher">
      <PortalRings opening={opening} paused={hidden} />
      <Button variant="primary" icon="arrow-right" className="ms-launcher__cta" onClick={launch} disabled={opening}>
        {t("museum.launcher.cta")}
      </Button>
      <p className="ms-launcher__hint">{t("museum.launcher.hint")}</p>
    </div>
  );
}
