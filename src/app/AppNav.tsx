import type { LanguageService } from "../shared/contracts";
import { routeToHash, type Route } from "./router";
import "./AppNav.css";

type Door = "museum" | "journey" | "play" | "passport";

const DOORS: { id: Door; to: Route; icon: string }[] = [
  {
    id: "museum",
    to: { name: "home" },
    icon: "M3 20.5h18M4.5 9.5h15M12 3.5l8 5H4l8-5zM6.5 9.5v8.5M10 9.5v8.5M14 9.5v8.5M17.5 9.5v8.5",
  },
  { id: "journey", to: { name: "journey" }, icon: "M4 20.5V11a8 8 0 0 1 16 0v9.5M3 20.5h18M8.5 20.5v-5h7v5M9 11.5h6" },
  {
    id: "play",
    to: { name: "play" },
    icon: "M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8L8 13.5l-4.3-4 5.8-.7z",
  },
  {
    id: "passport",
    to: { name: "passport" },
    icon: "M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11zM6.5 3.5v17M12.5 8a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM10 16.5h5",
  },
];

/** Quelle porte est « ouverte » pour la route courante. */
export function doorOf(route: Route): Door {
  switch (route.name) {
    case "journey":
      return "journey";
    case "play":
    case "hunt":
    case "quiz":
    case "duel":
    case "party":
      return "play";
    case "passport":
      return "passport";
    default:
      return "museum";
  }
}

/**
 * Navigation à 4 portes (brief v2-5) : Musée · Traversée · Jeux · Carnet.
 * Ordinateur : dans l'en-tête. Téléphone : barre fixe en bas, au pouce.
 */
export function AppNav({ route, language }: { route: Route; language: LanguageService }) {
  const current = doorOf(route);
  return (
    <nav className="doors" aria-label={language.t("app.nav.label")}>
      {DOORS.map((door) => (
        <a
          key={door.id}
          className="doors__door"
          href={routeToHash(door.to)}
          aria-current={door.id === current ? "page" : undefined}
        >
          <svg className="doors__icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
            <path d={door.icon} />
          </svg>
          <span className="doors__label">{language.t(`app.nav.${door.id}`)}</span>
        </a>
      ))}
    </nav>
  );
}
