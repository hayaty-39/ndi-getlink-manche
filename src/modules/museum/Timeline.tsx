import { useEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent } from "react";
import type { AppServices, Category } from "../../shared/contracts";
import {
  findObject,
  museumRooms,
  PROJECTION_AFTER,
  timeline,
  TIMELINE_END,
  TIMELINE_START,
} from "../../content/museum";
import { ensureMuseumMessages } from "./museum.messages";
import { ROOM_ACCENT } from "./roomAccent";
import { filterEntries, frontierPosition, layoutPositions, pickYear, yearsOf } from "./timelineLayout";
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
/** Écart minimal entre deux nœuds (fraction du fil) pour garder des cibles de 44 px séparées. */
const MIN_GAP = 0.07;

const roomOf = (category: Category) => museumRooms.find((r) => r.category === category);
const accentOf = (category: Category) => {
  const room = roomOf(category);
  return room ? ROOM_ACCENT[room.id] : "var(--gold-400)";
};

/**
 * Frise 2006–2046 (HA-4) : « le Fil du Temps ».
 * Fil continu jusqu'en 2026, pointillé et holographique après (projections étiquetées).
 * Point focal : l'année sélectionnée et ses repères.
 */
export function Timeline({ services, year, cat, onChange }: TimelineProps) {
  const { language } = services;
  ensureMuseumMessages(language);
  const lang = language.getLang();
  const t = (key: string, vars?: Record<string, string | number>) => language.t(key, vars);

  const entries = useMemo(() => filterEntries(timeline, cat), [cat]);
  const years = useMemo(() => yearsOf(entries), [entries]);
  const positions = useMemo(
    () => layoutPositions(years, TIMELINE_START, TIMELINE_END, MIN_GAP),
    [years],
  );
  const frontier = frontierPosition(years, positions, PROJECTION_AFTER);
  const selected = pickYear(years, year);
  const selectedIndex = selected === null ? -1 : years.indexOf(selected);
  const selectedEntries = entries.filter((e) => e.year === selected);

  // Après un choix : au clavier, le focus suit l'année (flèches) ; au clic sur mobile,
  // on remonte vers le détail de l'année, placé au-dessus du fil.
  const trackRef = useRef<HTMLDivElement>(null);
  const yearRef = useRef<HTMLElement>(null);
  const afterChange = useRef<"focus" | "reveal" | null>(null);
  useEffect(() => {
    const action = afterChange.current;
    afterChange.current = null;
    if (action === "focus") {
      trackRef.current?.querySelector<HTMLButtonElement>(`[data-year="${selected}"]`)?.focus();
    } else if (action === "reveal" && window.matchMedia("(max-width: 899px)").matches) {
      const top = yearRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0 || top > window.innerHeight / 2) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        yearRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    }
  }, [selected]);

  const select = (next: number | undefined, then: "focus" | "reveal" | null = null) => {
    if (next === undefined) return;
    afterChange.current = then;
    onChange({ year: next, cat });
  };

  const onTrackKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number | undefined> = {
      ArrowLeft: years[selectedIndex - 1],
      ArrowUp: years[selectedIndex - 1],
      ArrowRight: years[selectedIndex + 1],
      ArrowDown: years[selectedIndex + 1],
      Home: years[0],
      End: years[years.length - 1],
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(moves[event.key], "focus");
  };

  return (
    <div className="ms-timeline">
      <p className="ms-timeline__eyebrow">{t("museum.timeline.eyebrow")}</p>
      <h1 className="ms-timeline__title">{t("museum.timeline.title")}</h1>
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
        <p className="ms-timeline__empty">{t("museum.timeline.empty")}</p>
      ) : (
        <div className="ms-timeline__body">
          <div className="ms-thread-wrap">
            <div
              className="ms-thread"
              ref={trackRef}
              role="group"
              aria-label={t("museum.timeline.yearsLabel")}
              onKeyDown={onTrackKey}
              style={{ "--ms-frontier": frontier ?? 1, "--ms-count": years.length } as CSSProperties}
            >
              <div className="ms-thread__real" aria-hidden="true" />
              {frontier !== null && (
                <>
                  <div className="ms-thread__future" aria-hidden="true" />
                  <span className="ms-thread__frontier">{t("museum.timeline.frontier")}</span>
                </>
              )}
              {years.map((y) => {
                const isSelected = y === selected;
                const projection = y > PROJECTION_AFTER;
                return (
                  <button
                    key={y}
                    type="button"
                    className="ms-node"
                    data-year={y}
                    data-projection={projection ? "true" : "false"}
                    aria-pressed={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    style={{ "--pos": positions.get(y) ?? 0 } as CSSProperties}
                    onClick={() => select(y, "reveal")}
                  >
                    <span className="ms-node__dot" aria-hidden="true" />
                    <span className="ms-node__year">{y}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ms-step">
            <button
              type="button"
              className="ms-step__btn"
              onClick={() => select(years[selectedIndex - 1])}
              disabled={selectedIndex <= 0}
            >
              <svg className="ms-step__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M15 5l-7 7 7 7" />
              </svg>
              {t("museum.timeline.prev")}
            </button>
            <button
              type="button"
              className="ms-step__btn"
              onClick={() => select(years[selectedIndex + 1])}
              disabled={selectedIndex >= years.length - 1}
            >
              {t("museum.timeline.next")}
              <svg className="ms-step__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <section
            ref={yearRef}
            className="ms-year"
            data-projection={selected > PROJECTION_AFTER ? "true" : "false"}
            aria-live="polite"
            aria-label={t("museum.timeline.selected", { year: selected, count: selectedEntries.length })}
          >
            <span className="ms-year__watermark" key={selected} aria-hidden="true">
              {selected}
            </span>
            <ul className="ms-year__list">
              {selectedEntries.map((entry) => {
                const room = roomOf(entry.category);
                const object = entry.objectId ? findObject(entry.objectId) : undefined;
                return (
                  <li
                    key={`${entry.year}-${entry.title.fr}`}
                    className="ms-milestone"
                    data-projection={entry.isProjection ? "true" : "false"}
                    style={{ "--room-accent": accentOf(entry.category) } as CSSProperties}
                  >
                    <span className="ms-milestone__cat">
                      {room?.title[lang]}
                      {entry.isProjection && <span className="ms-badge">{t("museum.object.projection")}</span>}
                    </span>
                    <h2 className="ms-milestone__title">{entry.title[lang]}</h2>
                    {entry.source && (
                      <p className="ms-milestone__source">{t("museum.timeline.source", { source: entry.source })}</p>
                    )}
                    {object && (
                      <a className="ms-milestone__link" href={`#/room/${object.roomId}/${object.id}`}>
                        {t("museum.timeline.open")}
                        <svg className="ms-step__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
