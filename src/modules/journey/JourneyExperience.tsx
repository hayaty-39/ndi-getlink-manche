import { useCallback, useEffect, useRef, useState } from "react";
import type { AppServices, JourneyState } from "../../shared/contracts";
import { ConnectionSignal } from "./ConnectionSignal";
import { DemoPanel } from "./DemoPanel";
import { FamilyBreakCard } from "./FamilyBreakCard";
import { formatClock } from "./formatClock";
import { useDarkTheme, useDocumentHidden, useServiceValue } from "./hooks";
import { ensureJourneyMessages } from "./journey.messages";
import { JOURNEY_TIMELINE } from "./journeyTimeline";
import { JourneyPortal } from "./JourneyPortal";
import "./JourneyExperience.css";

export interface JourneyExperienceProps {
  services: AppServices;
  onExit(): void;
  /** Utilisé par FAMILY_BREAK (KH-3). */
  onOpenActivity(type: "treasure" | "quiz"): void;
}

type Phase = "idle" | "running" | "completed";

function phaseOf(state: JourneyState): Phase {
  if (state === "idle") return "idle";
  if (state === "completed") return "completed";
  return "running";
}

/** Durée d'affichage du tampon UK_CONTROL. */
const STAMP_MS = 2_600;

/**
 * Écran de la traversée.
 * KH-2 : départ, portail animé, progression, temps écoulé, étape, connexion.
 * KH-3 : effets propres à l'écran (tampon UK_CONTROL, traînées du tunnel, carte FAMILY_BREAK) et panneau démo.
 * Les effets globaux (langue, thème, tremblement) sont appliqués par le contrôleur (journeyEffects.ts).
 */
export function JourneyExperience({ services, onExit, onOpenActivity }: JourneyExperienceProps) {
  const { journey, network, offline, language } = services;
  ensureJourneyMessages(language);

  // Abonnements aux services (re-rendu à chaque changement).
  useServiceValue(
    useCallback((onChange: () => void) => language.subscribe(onChange), [language]),
    useCallback(() => language.getLang(), [language]),
  );
  const snapshot = useServiceValue(
    useCallback((onChange: () => void) => journey.subscribe(onChange), [journey]),
    useCallback(() => journey.getSnapshot(), [journey]),
  );
  const connection = useServiceValue(
    useCallback((onChange: () => void) => network.subscribe(onChange), [network]),
    useCallback(() => network.getState(), [network]),
  );
  const offlineStatus = useServiceValue(
    useCallback((onChange: () => void) => offline.subscribe(onChange), [offline]),
    useCallback(() => offline.getStatus(), [offline]),
  );

  // Au premier affichage : vraie vérification réseau et préparation hors ligne (jamais simulées ici).
  useEffect(() => {
    void network.probe();
    if (offline.getStatus().state === "idle") void offline.prepare();
  }, [network, offline]);

  const hidden = useDocumentHidden();
  const inTunnel = useDarkTheme();
  const t = (key: string, vars?: Record<string, string | number>) => language.t(key, vars);
  const phase = phaseOf(snapshot.state);

  // Effets propres à l'écran, déclenchés par les événements (auto ou manuels).
  // L'annonce visible et lue par les lecteurs d'écran est faite par JourneyAnnouncer (toutes les pages).
  const [stampKey, setStampKey] = useState<number | null>(null);
  const [breakOpen, setBreakOpen] = useState(false);
  useEffect(
    () =>
      journey.onEvent((event) => {
        if (event.type === "UK_CONTROL") setStampKey(event.at);
        if (event.type === "FAMILY_BREAK") setBreakOpen(true);
      }),
    [journey],
  );
  useEffect(() => {
    if (stampKey === null) return;
    const timer = setTimeout(() => setStampKey(null), STAMP_MS);
    return () => clearTimeout(timer);
  }, [stampKey]);

  const closeBreak = () => {
    setBreakOpen(false);
    headingRef.current?.focus();
  };

  // Après un changement de phase, le focus va sur le titre pour ne pas perdre l'utilisateur au clavier.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousPhase = useRef<Phase>(phase);
  useEffect(() => {
    if (previousPhase.current !== phase) headingRef.current?.focus();
    previousPhase.current = phase;
  }, [phase]);

  const progress = snapshot.durationMs > 0 ? Math.min(snapshot.elapsedMs / snapshot.durationMs, 1) : 0;
  const percent = Math.round(progress * 100);
  const elapsed = formatClock(snapshot.elapsedMs);
  const total = formatClock(snapshot.durationMs);

  return (
    <section
      className="jr"
      data-phase={phase}
      data-tunnel={inTunnel ? "true" : "false"}
      aria-labelledby="jr-heading"
    >
      {inTunnel && (
        <div className="jr-trails" data-paused={hidden ? "true" : "false"} aria-hidden="true">
          <div className="jr-trails__floor">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className={`jr-trails__streak jr-trails__streak--${i + 1}`} />
            ))}
          </div>
        </div>
      )}

      {stampKey !== null && (
        <div key={stampKey} className="jr-stamp" aria-hidden="true">
          <span className="jr-stamp__title">{t("journey.stamp.title")}</span>
          <span className="jr-stamp__sub">{t("journey.stamp.sub")}</span>
        </div>
      )}

      <header className="jr__top">
        <button type="button" className="jr-btn jr-btn--ghost" onClick={onExit}>
          <svg className="jr-btn__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {/* Sur petit écran, seule la flèche reste visible ; le texte reste le nom accessible. */}
          <span className="jr-btn__label">{t("journey.exit")}</span>
        </button>
        <div className="jr__top-end">
          <ConnectionSignal
            state={connection}
            label={t("journey.net.label")}
            text={t(`journey.net.${connection}`)}
          />
          {/* L'en-tête de l'app est masqué pendant la traversée : la bascule FR/EN manuelle reste disponible ici. */}
          <button
            type="button"
            className="jr-btn jr-btn--ghost jr-lang"
            aria-label={t("journey.lang.label")}
            onClick={() => void language.setLang(language.getLang() === "fr" ? "en" : "fr", "user")}
          >
            {t("journey.lang.switch")}
          </button>
        </div>
      </header>

      <div className="jr__stage">
        <div className="jr__portal-zone">
          {phase !== "idle" && (
            <span className="jr__watermark" aria-hidden="true">
              {elapsed}
            </span>
          )}
          {/* Une seule animation continue : dans le tunnel, les anneaux s'arrêtent et les traînées prennent le relais. */}
          <JourneyPortal open={phase !== "idle"} paused={hidden || inTunnel} />
        </div>

        <div className="jr__panel" key={phase}>
          {phase === "idle" && (
            <>
              <p className="jr__eyebrow">{t("journey.eyebrow")}</p>
              <h1 id="jr-heading" className="jr__title" ref={headingRef} tabIndex={-1}>
                {t("journey.title")}
              </h1>
              <p className="jr__lead">{t("journey.lead")}</p>
              <p className="jr__offline" data-state={offlineStatus.state}>
                {t(`journey.offline.${offlineStatus.state}`)}
              </p>
              {/* Un seul bouton doré : si la carte « Pause en famille » est ouverte (démo), elle le porte. */}
              <button
                type="button"
                className={breakOpen ? "jr-btn jr-btn--ghost" : "jr-btn jr-btn--primary"}
                onClick={() => journey.start()}
              >
                {t("journey.start")}
              </button>
            </>
          )}

          {phase !== "idle" && (
            <>
              <p className="jr__eyebrow">
                {t("journey.step", { current: snapshot.stepIndex, total: snapshot.stepCount })}
              </p>
              <h1
                id="jr-heading"
                className="jr__title"
                ref={headingRef}
                tabIndex={-1}
                aria-live="polite"
              >
                {t(`journey.state.${snapshot.state}`)}
              </h1>

              <p className="jr__clock">
                <span className="jr-visually-hidden">
                  {t("journey.elapsed", { elapsed, total })}
                </span>
                <span aria-hidden="true">
                  <span className="jr__clock-now">{elapsed}</span>
                  <span className="jr__clock-total"> / {total}</span>
                </span>
              </p>

              <div
                className="jr-thread"
                role="progressbar"
                aria-label={t("journey.progress")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-valuetext={`${percent} %`}
              >
                <div className="jr-thread__line" />
                <div className="jr-thread__fill" style={{ transform: `scaleX(${progress})` }} />
                {JOURNEY_TIMELINE.map((step) => (
                  <span
                    key={step.type}
                    className="jr-thread__node"
                    data-passed={progress >= step.at ? "true" : "false"}
                    style={{ left: `${step.at * 100}%` }}
                    aria-hidden="true"
                  />
                ))}
              </div>

              {snapshot.lastEvent && (
                <p className="jr__event">
                  {t("journey.lastEvent", { event: t(`journey.event.${snapshot.lastEvent.type}`) })}
                </p>
              )}

              {phase === "running" && (
                <button type="button" className="jr-btn jr-btn--ghost" onClick={() => journey.stop()}>
                  {t("journey.stop")}
                </button>
              )}

              {phase === "completed" && (
                <>
                  <p className="jr__lead">{t("journey.completed")}</p>
                  <div className="jr__actions">
                    {/* Si la carte « Pause en famille » est ouverte, c'est elle qui porte le bouton doré. */}
                    <button
                      type="button"
                      className={breakOpen ? "jr-btn jr-btn--ghost" : "jr-btn jr-btn--primary"}
                      onClick={onExit}
                    >
                      {t("journey.exit")}
                    </button>
                    <button type="button" className="jr-btn jr-btn--ghost" onClick={() => journey.reset()}>
                      {t("journey.restart")}
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {breakOpen && (
            <FamilyBreakCard
              t={t}
              onChoose={(type) => {
                setBreakOpen(false);
                onOpenActivity(type);
              }}
              onClose={closeBreak}
            />
          )}
        </div>
      </div>

      <DemoPanel t={t} onTrigger={(type) => journey.trigger(type)} />
    </section>
  );
}
