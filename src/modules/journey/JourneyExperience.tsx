import { useCallback, useEffect, useRef } from "react";
import type { AppServices, JourneyState } from "../../shared/contracts";
import { ConnectionSignal } from "./ConnectionSignal";
import { formatClock } from "./formatClock";
import { useDocumentHidden, useServiceValue } from "./hooks";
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

/**
 * Écran de la traversée (KH-2) : départ, portail animé, progression, temps écoulé, étape, connexion.
 * Les effets des 5 événements et le panneau démo arrivent avec KH-3.
 */
export function JourneyExperience({ services, onExit }: JourneyExperienceProps) {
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
  const t = (key: string, vars?: Record<string, string | number>) => language.t(key, vars);
  const phase = phaseOf(snapshot.state);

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
    <section className="jr" data-phase={phase} aria-labelledby="jr-heading">
      <header className="jr__top">
        <button type="button" className="jr-btn jr-btn--ghost" onClick={onExit}>
          <svg className="jr-btn__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {t("journey.exit")}
        </button>
        <ConnectionSignal
          state={connection}
          label={t("journey.net.label")}
          text={t(`journey.net.${connection}`)}
        />
      </header>

      <div className="jr__stage">
        <div className="jr__portal-zone">
          {phase !== "idle" && (
            <span className="jr__watermark" aria-hidden="true">
              {elapsed}
            </span>
          )}
          <JourneyPortal open={phase !== "idle"} paused={hidden} />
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
              <button type="button" className="jr-btn jr-btn--primary" onClick={() => journey.start()}>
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
                    <button type="button" className="jr-btn jr-btn--primary" onClick={onExit}>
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
        </div>
      </div>
    </section>
  );
}
