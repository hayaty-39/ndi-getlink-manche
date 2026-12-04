import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { LanguageService } from "../shared/contracts";
import { Icon, type IconName } from "../shared/components";
import { routeToHash, type Route } from "./router";

type Tab = { route: Route; icon: IconName };

const LEFT: Tab[] = [
  { route: { name: "home" }, icon: "home" },
  { route: { name: "rooms" }, icon: "rooms" },
];
const RIGHT: Tab[] = [{ route: { name: "timeline" }, icon: "timeline" }];
const ACTIVITIES: Tab[] = [
  { route: { name: "living" }, icon: "relic" },
  { route: { name: "hunt" }, icon: "treasure" },
  { route: { name: "quiz" }, icon: "quiz" },
  { route: { name: "duel" }, icon: "duel" },
  { route: { name: "party" }, icon: "party" },
  { route: { name: "play" }, icon: "activities" },
  { route: { name: "passport" }, icon: "passport" },
];

/** Position de l'onglet actif (0 à 4) pour le fil doré ; null si aucun (ex. traversée). */
function activeIndex(route: Route): number | null {
  switch (route.name) {
    case "home":
      return 0;
    case "rooms":
    case "room":
      return 1;
    case "timeline":
      return 3;
    case "living":
    case "hunt":
    case "quiz":
    case "play":
    case "passport":
    case "duel":
    case "party":
      return 4;
    default:
      return null;
  }
}

/**
 * « Le tableau de bord du Shuttle » : barre de navigation en bas de l'écran sur mobile (< 900 px).
 * 5 entrées : Accueil · Salles · Traversée (portail doré, au centre) · Frise · Activités.
 * « Activités » ouvre un panneau (Living Museum, chasse au trésor, quiz famille).
 * Le fil doré glisse sous l'onglet actif. Sur ordinateur, la navigation du haut reste (App.tsx).
 */
export function TabBar({ route, language }: { route: Route; language: LanguageService }) {
  const t = (key: string) => language.t(key);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const index = activeIndex(route);

  // Changer de page ferme le panneau.
  const routeKey = routeToHash(route);
  useEffect(() => setOpen(false), [routeKey]);

  // Échap ou clic en dehors ferment le panneau ; Échap rend le focus au bouton.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const link = ({ route: r, icon }: Tab) => (
    <a
      key={r.name}
      className="app-tab"
      href={routeToHash(r)}
      aria-current={activeIndex(r) === index ? "page" : undefined}
    >
      <Icon name={icon} size={22} />
      <span className="app-tab__label">{t(`app.nav.${r.name}`)}</span>
    </a>
  );

  return (
    <nav className="app-tabbar" aria-label={t("app.nav.label")}>
      {open && (
        <div ref={panelRef} id="app-activities" className="app-acts">
          <ul className="app-acts__list">
            {ACTIVITIES.map(({ route: r, icon }) => (
              <li key={r.name}>
                <a
                  className="app-acts__link"
                  href={routeToHash(r)}
                  aria-current={r.name === route.name ? "page" : undefined}
                >
                  <Icon name={icon} size={22} />
                  {t(`app.nav.${r.name}`)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="app-tabbar__row">
        {index !== null && (
          <span
            className="app-tabbar__thread"
            style={{ "--app-tab-index": index } as CSSProperties}
            aria-hidden="true"
          />
        )}
        {LEFT.map(link)}
        <a className="app-tab app-tab--portal" href={routeToHash({ name: "journey" })}>
          <span className="app-tab__portal">
            <Icon name="portal" size={24} />
          </span>
          <span className="app-tab__label">{t("app.nav.journey")}</span>
        </a>
        {RIGHT.map(link)}
        <button
          ref={buttonRef}
          type="button"
          className="app-tab"
          aria-expanded={open}
          aria-controls="app-activities"
          aria-label={t("app.nav.activitiesLabel")}
          aria-current={index === 4 ? "page" : undefined}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="activities" size={22} />
          <span className="app-tab__label" aria-hidden="true">
            {t("app.nav.activities")}
          </span>
        </button>
      </div>
    </nav>
  );
}
