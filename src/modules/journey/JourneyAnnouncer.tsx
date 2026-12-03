import { useCallback, useEffect, useState, type AnimationEvent } from "react";
import type { AppServices, JourneyEvent } from "../../shared/contracts";
import { usePrefersReducedMotion, useServiceValue } from "./hooks";
import { JourneyIcon } from "./JourneyIcon";
import { ensureJourneyMessages } from "./journey.messages";
import { JourneyScene, SCENE_MS } from "./JourneyScene";
import "./JourneyAnnouncer.css";

export interface JourneyAnnouncerProps {
  services: Pick<AppServices, "journey" | "language">;
  /** FAMILY_BREAK : ouvre la page des jeux (#/play), fourni par l'intégration. Sans lui, pas de bouton. */
  onOpenPlay?(): void;
}

interface Announcement {
  event: JourneyEvent;
  /** Change à chaque événement : relance les animations même pour deux événements identiques. */
  id: number;
}

/**
 * « L'annonce du train » : à chaque événement de la traversée (auto ou démo), sur toutes les pages,
 * d'abord une scène plein écran de 1,6 s (KH-7, JourneyScene), puis un message court en haut de l'écran
 * qui dit ce qui se passe et ce qui change.
 * Une seule annonce à la fois ; elle part seule après la fin de sa ligne dorée (5 s), qui se met
 * en pause au survol et au focus ; elle peut être fermée. Lue par les lecteurs d'écran (role="status").
 */
export function JourneyAnnouncer({ services, onOpenPlay }: JourneyAnnouncerProps) {
  const { journey, language } = services;
  ensureJourneyMessages(language);
  // Re-rendu au changement de langue : UK_CONTROL et FRANCE_RETURN s'affichent dans la nouvelle langue.
  useServiceValue(
    useCallback((onChange: () => void) => language.subscribe(onChange), [language]),
    useCallback(() => language.getLang(), [language]),
  );
  const t = (key: string) => language.t(key);
  // Avec le mouvement réduit, l'écran ne tremble pas : le texte de ROUGH_SEA ne doit pas le dire.
  const reducedMotion = usePrefersReducedMotion();
  const changeKey = (type: JourneyEvent["type"]) =>
    type === "ROUGH_SEA" && reducedMotion ? "journey.change.ROUGH_SEA.reduced" : `journey.change.${type}`;

  const [scene, setScene] = useState<Announcement | null>(null);
  const [current, setCurrent] = useState<Announcement | null>(null);
  const [leaving, setLeaving] = useState(false);

  // Un événement : la scène se joue, l'annonce précédente part ; un nouvel événement remplace l'ancien.
  useEffect(() => {
    let counter = 0;
    return journey.onEvent((event) => {
      counter += 1;
      setCurrent(null);
      setScene({ event, id: counter });
    });
  }, [journey]);

  // Fin de la scène : l'annonce prend le relais.
  useEffect(() => {
    if (!scene) return;
    const timer = setTimeout(() => {
      setLeaving(false);
      setCurrent(scene);
      setScene(null);
    }, SCENE_MS);
    return () => clearTimeout(timer);
  }, [scene]);

  // Fin de la ligne dorée → départ ; fin du départ → retrait.
  const onAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.animationName === "jr-ann-timer") setLeaving(true);
    if (e.animationName === "jr-ann-out") setCurrent(null);
  };

  const type = current?.event.type;

  return (
    <>
      {scene && <JourneyScene key={scene.id} type={scene.event.type} reduced={reducedMotion} />}
      <div className="jr-ann-region" role="status">
        {current && type && (
          <div
            key={current.id}
            className="jr-ann"
            data-event={type}
            data-leaving={leaving ? "true" : "false"}
            onAnimationEnd={onAnimationEnd}
          >
            <span className="jr-ann__icon">
              <JourneyIcon name={type} />
            </span>
            <p className="jr-ann__body">
              <span className="jr-ann__title">{t(`journey.event.${type}`)}</span>
              <span className="jr-ann__text">{t(changeKey(type))}</span>
            </p>
            {type === "FAMILY_BREAK" && onOpenPlay && (
              <button type="button" className="jr-ann__action" onClick={onOpenPlay}>
                {t("journey.ann.play")}
              </button>
            )}
            <button
              type="button"
              className="jr-ann__close"
              aria-label={t("journey.ann.close")}
              onClick={() => setLeaving(true)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <span className="jr-ann__timer" aria-hidden="true" />
          </div>
        )}
      </div>
    </>
  );
}
