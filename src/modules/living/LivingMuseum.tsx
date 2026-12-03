import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { findObject, museumRooms } from "../../content/museum";
import type { MuseumObject, Services } from "../../shared/contracts";
import { DRAG_THRESHOLD, firstSentence, HOLD_MS, stepTilt, tiltFromDrag } from "./gestures";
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

/** Segments de l'anneau qui se remplit pendant l'appui. */
const HOLD_SEGMENTS = 24;

/** true quand l'utilisateur demande moins de mouvement ; suit les changements. */
function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const read = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  const [reduced, setReduced] = useState(read);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(query);
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

interface Gesture {
  pointerId: number;
  startX: number;
  startTilt: number;
  width: number;
  dragging: boolean;
}

/**
 * Living Museum v2 (KH-8) : on fait tourner la relique en la glissant, on la réveille en restant appuyé 0,8 s
 * (un anneau doré se remplit). Réveillée, elle raconte sa découverte en une phrase sourcée (extraite du musée).
 * Clavier : flèches pour tourner, Entrée ou Espace pour réveiller tout de suite. Bouton « Réveiller » visible.
 * Mouvement réduit : pas de rotation ni d'anneau, un simple appui réveille la relique.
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
  const reduced = useReducedMotion();
  /** Rotation de la relique (degrés, autour de l'axe vertical). */
  const [tilt, setTilt] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [holding, setHolding] = useState(false);
  const gesture = useRef<Gesture | null>(null);
  const holdTimer = useRef<number | undefined>(undefined);
  /** Le dernier geste était un glisser : le « clic » qui suit ne doit pas réveiller la relique. */
  const justDragged = useRef(false);

  const cancelHold = useCallback(() => {
    if (holdTimer.current !== undefined) window.clearTimeout(holdTimer.current);
    holdTimer.current = undefined;
    setHolding(false);
  }, []);
  // Changement de relique ou départ de la page : on arrête l'appui en cours et on remet la relique de face.
  useEffect(() => {
    setTilt(0);
    return cancelHold;
  }, [selected, cancelHold]);

  const entry = ENTRIES[selected] ?? ENTRIES[0];
  if (!entry) return null;
  const { relic, object } = entry;
  const wakeCount = wakes[object.id] ?? 0;
  const awake = wakeCount > 0;
  const room = museumRooms.find((r) => r.id === object.roomId);
  const title = object.title[lang];

  const wake = () => setWakes((w) => ({ ...w, [object.id]: (w[object.id] ?? 0) + 1 }));

  const onRelicPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId); // le glisser continue même si le doigt sort de la relique
    } catch {
      // pointeur déjà relâché : sans importance
    }
    justDragged.current = false;
    gesture.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startTilt: tilt,
      width: e.currentTarget.getBoundingClientRect().width,
      dragging: false,
    };
    if (reduced) return; // mouvement réduit : le simple appui (clic) suffit
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = undefined;
      setHolding(false);
      wake();
    }, HOLD_MS);
  };
  const onRelicPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    if (!g.dragging && Math.abs(dx) > DRAG_THRESHOLD) {
      g.dragging = true;
      justDragged.current = true;
      cancelHold();
      setDragging(true);
    }
    if (g.dragging && !reduced) setTilt(tiltFromDrag(g.startTilt, dx, g.width));
  };
  const onRelicPointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    cancelHold();
    if (g.dragging) {
      setDragging(false);
      setTilt(0); // la relique revient doucement de face (transition CSS)
    }
  };
  // Clavier (Entrée, Espace : detail === 0) : réveil immédiat. Mouvement réduit : un appui suffit.
  const onRelicClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    if (e.detail === 0 || reduced) wake();
  };
  const onRelicKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const direction = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;
    e.preventDefault();
    if (!reduced) setTilt((t0) => stepTilt(t0, direction));
  };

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
            {holding && (
              <svg className="lv-hold" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                {Array.from({ length: HOLD_SEGMENTS }, (_, i) => (
                  <g key={i} transform={`rotate(${(360 / HOLD_SEGMENTS) * i} 50 50)`}>
                    <line
                      className="lv-hold__seg"
                      x1="50"
                      y1="2"
                      x2="50"
                      y2="7"
                      style={{ animationDelay: `${Math.round((HOLD_MS / HOLD_SEGMENTS) * i)}ms` }}
                    />
                  </g>
                ))}
              </svg>
            )}
            <button
              type="button"
              className="lv-stage__relic"
              aria-label={t("living.wake", { title })}
              aria-describedby="lv-keys"
              data-holding={holding ? "true" : "false"}
              onPointerDown={onRelicPointerDown}
              onPointerMove={onRelicPointerMove}
              onPointerUp={onRelicPointerEnd}
              onPointerCancel={onRelicPointerEnd}
              onClick={onRelicClick}
              onKeyDown={onRelicKey}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span
                className="lv-turn"
                data-dragging={dragging ? "true" : "false"}
                style={{ "--lv-tilt": `${tilt}deg` } as CSSProperties}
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
              </span>
            </button>
            <span id="lv-keys" className="lv-visually-hidden">
              {t("living.keys")}
            </span>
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
                {/* La relique raconte sa découverte : la première phrase de sa fiche, avec sa source. */}
                <blockquote className="lv-card__story" key={wakeCount}>
                  <p>{firstSentence(object.details[lang])}</p>
                </blockquote>
                {object.source && (
                  <p className="lv-card__source">{t("living.source", { source: object.source })}</p>
                )}
                <button type="button" className="lv-btn" onClick={wake}>
                  {t("living.replay")}
                </button>
              </>
            ) : (
              <>
                <p className="lv-card__hint">{t(reduced ? "living.hintReduced" : "living.hint")}</p>
                <button type="button" className="lv-btn" onClick={wake}>
                  {t("living.wakeBtn")}
                </button>
              </>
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
