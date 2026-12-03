import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { AppServices, Category, TimelineEntry } from "../../shared/contracts";
import {
  findObject,
  museumRooms,
  PROJECTION_AFTER,
  timeline,
  TIMELINE_END,
  TIMELINE_START,
} from "../../content/museum";
import { Badge, Icon, StateScreen } from "../../shared/components";
import { ensureMuseumMessages } from "./museum.messages";
import { ROOM_ACCENT } from "./roomAccent";
import { digitsOf, dragPosition, filterEntries, nearestYear, pickYear, stepYear, yearsOf } from "./timelineLayout";
import "./Timeline.css";

export interface TimelineProps {
  services: AppServices;
  /** Année demandée (dans l'adresse) ; la plus proche disponible est affichée. */
  year?: number;
  /** Filtre de catégorie (dans l'adresse) ; absent = toutes. */
  cat?: Category;
  /** Nouvelle année ou nouveau filtre : l'intégration met à jour l'adresse. */
  onChange(next: { year?: number; cat?: Category }): void;
}

const FILTERS: (Category | undefined)[] = [undefined, "invention", "discovery", "innovation"];

/* Géométrie du cadran (unités du viewBox SVG). Le centre est loin sous l'écran : on n'en voit que le haut. */
const VB_W = 600;
const VB_H = 170;
const CX = 300;
const CY = 700;
const R = 640;
const DEG_PER_YEAR = 3.2;
/** Longueur d'arc d'une année, en unités du viewBox (pour que le cadran suive le doigt exactement). */
const ARC_PER_YEAR = (R * DEG_PER_YEAR * Math.PI) / 180;
const ALL_YEARS = Array.from({ length: TIMELINE_END - TIMELINE_START + 1 }, (_, i) => TIMELINE_START + i);
/** Sous ce déplacement (px), un appui est un clic (choisir une année), pas un glissement. */
const CLICK_SLOP = 6;

const roomOf = (category: Category) => museumRooms.find((r) => r.category === category);
const accentOf = (category: Category) => {
  const room = roomOf(category);
  return room ? ROOM_ACCENT[room.id] : "var(--gold-400)";
};

/** Le repère mis en vitrine : celui qui a un objet (donc un dessin), sinon le premier. */
const focalOf = (entries: TimelineEntry[]) => entries.find((e) => e.objectId) ?? entries[0];

/** Compteur à rouleaux : chaque chiffre est une bande 0–9 qui glisse. */
function Odometer({ value, fast }: { value: number; fast: boolean }) {
  return (
    <span className="tm-odo" data-fast={fast ? "true" : "false"} aria-hidden="true">
      {digitsOf(value).map((d, i) => (
        <span key={i} className="tm-odo__digit">
          <span className="tm-odo__strip" style={{ "--d": d } as CSSProperties}>
            {Array.from({ length: 10 }, (_, n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Frise « machine à remonter le temps » (HA-12, brief validé le 03/12/2026).
 * En bas, un grand cadran qu'on fait tourner (doigt, souris, molette, flèches) ; l'année s'affiche en
 * très grand sur un compteur à rouleaux ; la relique de l'année apparaît sur son socle.
 * Après 2026, la relique devient un hologramme cyan rayé, toujours étiquetée « Projection fictive ».
 */
export function Timeline({ services, year, cat, onChange }: TimelineProps) {
  const { language } = services;
  ensureMuseumMessages(language);
  const lang = language.getLang();
  const t = (key: string, vars?: Record<string, string | number>) => language.t(key, vars);

  const entries = useMemo(() => filterEntries(timeline, cat), [cat]);
  const years = useMemo(() => yearsOf(entries), [entries]);
  const selected = pickYear(years, year);

  // Glissement en cours : position continue du cadran (null = au repos, calé sur `selected`).
  const [dragPos, setDragPos] = useState<number | null>(null);
  const drag = useRef<{ x: number; origin: number; moved: boolean; pxPerYear: number } | null>(null);
  const pos = dragPos ?? selected ?? TIMELINE_START;
  const shownYear = dragPos !== null ? nearestYear(years, dragPos) : selected;
  // Deux années voisines (2019 et 2020) se chevaucheraient : on n'écrit qu'une étiquette sur deux,
  // et l'année affichée gagne toujours sa place.
  const labeled = new Set<number>();
  for (const y of [...years].sort((a, b) => a - b)) {
    if (y === shownYear) labeled.add(y);
    else if ((shownYear === null || Math.abs(y - shownYear) > 1) && !labeled.has(y - 1)) labeled.add(y);
  }
  const shownEntries = entries.filter((e) => e.year === shownYear);
  const focal = shownEntries.length > 0 ? focalOf(shownEntries) : undefined;
  const object = focal?.objectId ? findObject(focal.objectId) : undefined;
  const projection = shownYear !== null && shownYear > PROJECTION_AFTER;

  // Défilement rapide : les chiffres laissent une traînée.
  const displayed = Math.round(pos);
  const [fast, setFast] = useState(false);
  const lastChange = useRef(0);
  useEffect(() => {
    const now = performance.now();
    const quick = now - lastChange.current < 180;
    lastChange.current = now;
    if (!quick) return;
    setFast(true);
    const id = window.setTimeout(() => setFast(false), 260);
    return () => window.clearTimeout(id);
  }, [displayed]);

  // Franchir 2026 : un balayage de lumière traverse la vitrine.
  const [crossKey, setCrossKey] = useState(0);
  const wasProjection = useRef(projection);
  useEffect(() => {
    if (wasProjection.current !== projection) setCrossKey((k) => k + 1);
    wasProjection.current = projection;
  }, [projection]);

  const select = (next: number | null | undefined) => {
    if (next === null || next === undefined || next === selected) return;
    onChange({ year: next, cat });
  };
  const step = (dir: -1 | 1) => {
    if (selected !== null) select(stepYear(years, selected, dir));
  };

  /* ---------- Cadran : glisser ---------- */
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (selected === null) return;
    const width = e.currentTarget.getBoundingClientRect().width || VB_W;
    drag.current = { x: e.clientX, origin: pos, moved: false, pxPerYear: ARC_PER_YEAR * (width / VB_W) };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < CLICK_SLOP) return;
    d.moved = true;
    setDragPos(dragPosition(d.origin, dx, d.pxPerYear, TIMELINE_START, TIMELINE_END));
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      // Simple appui sur une année du cadran : on la choisit.
      const target = (e.target as Element).closest<SVGElement>("[data-year]");
      const y = target ? Number(target.dataset.year) : NaN;
      if (Number.isFinite(y)) select(y);
      return;
    }
    const final = dragPos;
    setDragPos(null);
    if (final !== null) select(nearestYear(years, final));
  };

  /* ---------- Cadran : molette (écouteur non passif pour ne pas faire défiler la page) ---------- */
  const dialRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    const el = dialRef.current;
    if (!el) return;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      e.preventDefault();
      const now = performance.now();
      if (now - last < 140) return;
      last = now;
      stepRef.current(delta > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  /* ---------- Cadran : clavier (role="slider") ---------- */
  const onDialKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (selected === null) return;
    const jump = (dir: -1 | 1, n: number) => {
      let y = selected;
      for (let i = 0; i < n; i++) y = stepYear(years, y, dir);
      return y;
    };
    const moves: Record<string, number | undefined> = {
      ArrowLeft: jump(-1, 1),
      ArrowDown: jump(-1, 1),
      ArrowRight: jump(1, 1),
      ArrowUp: jump(1, 1),
      PageDown: jump(-1, 3),
      PageUp: jump(1, 3),
      Home: years[0],
      End: years[years.length - 1],
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    select(moves[e.key]);
  };

  const room = focal ? roomOf(focal.category) : undefined;
  const others = shownEntries.filter((e) => e !== focal);

  return (
    <div className="ms-timeline tm">
      <p className="ms-timeline__eyebrow">{t("museum.timeline.eyebrow")}</p>
      <h1 className="tm__title">{t("museum.timeline.machine")}</h1>
      <p className="ms-timeline__lead">{t("museum.timeline.lead")}</p>

      <div className="ms-filters" role="group" aria-label={t("museum.timeline.filterLabel")}>
        {FILTERS.map((f) => (
          <button
            key={f ?? "all"}
            type="button"
            className="ms-filter"
            aria-pressed={f === cat}
            style={(f ? { "--room-accent": accentOf(f) } : undefined) as CSSProperties | undefined}
            onClick={() => onChange({ year: selected ?? undefined, cat: f })}
          >
            {t(`museum.timeline.filter.${f ?? "all"}`)}
          </button>
        ))}
      </div>

      {selected === null ? (
        <StateScreen
          as="h2"
          className="ms-timeline__empty"
          title={t("museum.timeline.empty")}
          text={t("museum.timeline.emptyText")}
        />
      ) : (
        <>
          {/* ---------- Vitrine : la relique, l'année, le repère ---------- */}
          <section
            className="tm-stage"
            data-projection={projection ? "true" : "false"}
            data-dragging={dragPos !== null ? "true" : "false"}
            style={{ "--room-accent": focal ? accentOf(focal.category) : "var(--gold-400)" } as CSSProperties}
            aria-label={t("museum.timeline.selected", { year: shownYear ?? selected, count: shownEntries.length })}
          >
            {crossKey > 0 && <span key={crossKey} className="tm-sweep" aria-hidden="true" />}

            <div className="tm-vitrine" key={shownYear ?? 0}>
              {object ? (
                <span
                  className="tm-relic"
                  role="img"
                  aria-label={object.title[lang]}
                  style={{ "--tm-src": `url("${object.imageSrc}")` } as CSSProperties}
                />
              ) : (
                <span className="tm-relic tm-relic--mark" aria-hidden="true" />
              )}
              <span className="tm-plinth" aria-hidden="true" />
            </div>

            <Odometer value={displayed} fast={fast} />

            {/* ---------- Le cadran ---------- */}
            <div
              ref={dialRef}
              className="tm-dial"
              role="slider"
              tabIndex={0}
              aria-label={t("museum.timeline.dial")}
              aria-valuemin={years[0]}
              aria-valuemax={years[years.length - 1]}
              aria-valuenow={selected}
              aria-valuetext={
                selected > PROJECTION_AFTER ? `${selected}, ${t("museum.object.projection")}` : String(selected)
              }
              data-dragging={dragPos !== null ? "true" : "false"}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onDialKey}
            >
              <svg className="tm-dial__svg" viewBox={`0 0 ${VB_W} ${VB_H}`} focusable="false" aria-hidden="true">
                <g
                  className="tm-dial__wheel"
                  style={{ transform: `rotate(${-(pos - TIMELINE_START) * DEG_PER_YEAR}deg)` }}
                >
                  <circle className="tm-dial__rim" cx={CX} cy={CY} r={R} />
                  {ALL_YEARS.map((y) => {
                    const label = labeled.has(y);
                    const angle = (y - TIMELINE_START) * DEG_PER_YEAR;
                    const has = years.includes(y);
                    const future = y > PROJECTION_AFTER;
                    return (
                      <g
                        key={y}
                        transform={`rotate(${angle} ${CX} ${CY})`}
                        className="tm-tick"
                        data-has={has ? "true" : "false"}
                        data-future={future ? "true" : "false"}
                        data-on={y === shownYear ? "true" : "false"}
                        {...(has ? { "data-year": y } : {})}
                      >
                        <line x1={CX} y1={CY - R} x2={CX} y2={CY - R + (has ? 26 : y % 5 === 0 ? 16 : 9)} />
                        {has && (
                          <>
                            <circle className="tm-tick__hit" cx={CX} cy={CY - R + 40} r="22" />
                            {label && (
                              <text x={CX} y={CY - R + 52}>
                                {y}
                              </text>
                            )}
                          </>
                        )}
                      </g>
                    );
                  })}
                  <g transform={`rotate(${(PROJECTION_AFTER + 0.5 - TIMELINE_START) * DEG_PER_YEAR} ${CX} ${CY})`}>
                    <line className="tm-frontier" x1={CX} y1={CY - R - 14} x2={CX} y2={CY - R + 70} />
                  </g>
                </g>
                {/* Repère fixe : l'aiguille en haut au centre. */}
                <path className="tm-dial__needle" d={`M${CX - 9} 2 L${CX + 9} 2 L${CX} 20 Z`} />
              </svg>
              <p className="tm-dial__hint" aria-hidden="true">
                <Icon name="chevron-left" size={16} />
                {t("museum.timeline.dialHint")}
                <Icon name="chevron-right" size={16} />
              </p>
            </div>

            {focal && (
              <div className="tm-info" key={`i${shownYear ?? 0}`} aria-live="polite">
                <p className="tm-info__cat">
                  {room?.title[lang]}
                  {focal.isProjection && <Badge variant="projection">{t("museum.object.projection")}</Badge>}
                </p>
                <h2 className="tm-info__title">{focal.title[lang]}</h2>
                {focal.source && <p className="tm-info__source">{t("museum.timeline.source", { source: focal.source })}</p>}
                {object && (
                  <a className="ms-milestone__link" href={`#/room/${object.roomId}/${object.id}`}>
                    {t("museum.timeline.open")}
                    <Icon name="arrow-right" />
                  </a>
                )}
                {others.length > 0 && (
                  <ul className="tm-info__others" aria-label={t("museum.timeline.also", { year: shownYear ?? selected })}>
                    {others.map((e) => (
                      <li key={e.title.fr}>
                        {e.title[lang]}
                        {e.isProjection && <> · {t("museum.object.projection")}</>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          <div className="ms-step">
            <button type="button" className="ms-step__btn" onClick={() => step(-1)} disabled={selected === years[0]}>
              <Icon name="chevron-left" />
              {t("museum.timeline.prev")}
            </button>
            <button
              type="button"
              className="ms-step__btn"
              onClick={() => step(1)}
              disabled={selected === years[years.length - 1]}
            >
              {t("museum.timeline.next")}
              <Icon name="chevron-right" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
