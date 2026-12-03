import { useCallback, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { findObject, museumRooms } from "../../content/museum";
import type { MuseumObject, Services } from "../../shared/contracts";
import { ensureLivingMessages } from "./living.messages";
import { RELICS, type Relic } from "./relics";
import "./LivingMuseum.css";

export interface LivingMuseumProps {
  services: Services;
}

interface Entry {
  relic: Relic;
  object: MuseumObject;
}

/** Associe chaque relique à son objet du musée (ignore une relique introuvable plutôt que d'inventer). */
const ENTRIES: Entry[] = RELICS.flatMap((relic) => {
  const object = findObject(relic.objectId);
  return object ? [{ relic, object }] : [];
});

/**
 * Living Museum (KH-4) : 3 reliques SVG qu'on « réveille » au clic, au toucher ou au clavier.
 * Une relique à la fois au centre (point focal), les autres dans un sélecteur (onglets).
 * Aucune animation continue : chaque réveil est ponctuel et rejouable.
 */
export function LivingMuseum({ services }: LivingMuseumProps) {
  const { language } = services;
  ensureLivingMessages(language);
  const lang = useSyncExternalStore(
    useCallback((onChange: () => void) => language.subscribe(onChange), [language]),
    useCallback(() => language.getLang(), [language]),
  );
  const t = (key: string, vars?: Record<string, string | number>) => language.t(key, vars);

  const [selected, setSelected] = useState(0);
  /** Nombre de réveils par objet : sert de clé pour rejouer l'animation CSS. */
  const [wakes, setWakes] = useState<Record<string, number>>({});
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const entry = ENTRIES[selected] ?? ENTRIES[0];
  if (!entry) return null;
  const { relic, object } = entry;
  const wakeCount = wakes[object.id] ?? 0;
  const awake = wakeCount > 0;
  const room = museumRooms.find((r) => r.id === object.roomId);
  const title = object.title[lang];

  const wake = () => setWakes((w) => ({ ...w, [object.id]: (w[object.id] ?? 0) + 1 }));

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = ENTRIES.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setSelected(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="lv" data-room={object.roomId} aria-labelledby="lv-heading">
      <header className="lv__head">
        <p className="lv__eyebrow">{t("living.eyebrow")}</p>
        <h1 id="lv-heading" className="lv__title">
          {t("living.title")}
        </h1>
        <p className="lv__lead">{t("living.lead")}</p>
      </header>

      <div className="lv__body">
        <div
          id="lv-panel"
          className="lv__panel"
          role="tabpanel"
          aria-labelledby={`lv-tab-${object.id}`}
        >
          <div className="lv-stage">
            <span className="lv-stage__year" aria-hidden="true">
              {object.year}
            </span>
            <div className="lv-stage__halo" data-awake={awake ? "true" : "false"} aria-hidden="true" />
            <button
              type="button"
              className="lv-stage__relic"
              aria-label={t("living.wake", { title })}
              onClick={wake}
            >
              <svg
                key={`${object.id}-${wakeCount}`}
                className={`lv-relic lv-relic--${object.id}`}
                data-awake={awake ? "true" : "false"}
                viewBox="0 0 240 212"
                aria-hidden="true"
                focusable="false"
              >
                <relic.Art />
              </svg>
            </button>
            <div className="lv-stage__plinth" aria-hidden="true" />
          </div>

          <div className="lv-card" key={object.id}>
            <p className="lv-card__meta">
              <span className="lv-card__room">{room ? room.title[lang] : ""}</span>
              <span className="lv-card__year">{object.year}</span>
              {object.isProjection && <span className="lv-card__projection">{t("living.projection")}</span>}
            </p>
            <h2 className="lv-card__title">{title}</h2>
            <p className="lv-card__summary">{object.summary[lang]}</p>

            {awake ? (
              <>
                <p className="lv-card__details">{object.details[lang]}</p>
                {object.source && (
                  <p className="lv-card__source">{t("living.source", { source: object.source })}</p>
                )}
                <button type="button" className="lv-btn" onClick={wake}>
                  {t("living.replay")}
                </button>
              </>
            ) : (
              <p className="lv-card__hint">{t("living.hint")}</p>
            )}
          </div>

          <p className="lv-visually-hidden" role="status">
            {awake ? t("living.awake", { title }) : ""}
          </p>
        </div>

        <div className="lv-tabs" role="tablist" aria-label={t("living.tabs")}>
          {ENTRIES.map(({ object: o }, index) => (
            <button
              key={o.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`lv-tab-${o.id}`}
              type="button"
              role="tab"
              className="lv-tab"
              data-room={o.roomId}
              aria-selected={index === selected}
              aria-controls="lv-panel"
              tabIndex={index === selected ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={(e) => onTabKey(e, index)}
            >
              <span className="lv-tab__year">{o.year}</span>
              <span className="lv-tab__title">{o.title[lang]}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
