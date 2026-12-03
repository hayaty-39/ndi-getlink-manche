import type { CSSProperties } from "react";
import type { AppServices } from "../../shared/contracts";
import { museumRooms, TIMELINE_END, type RoomId } from "../../content/museum";
import { JourneyLauncher } from "./JourneyLauncher";
import { ensureMuseumMessages } from "./museum.messages";
import "./MuseumHome.css";

export interface MuseumHomeProps {
  services: AppServices;
  /** Lancement de la traversée (l'intégration navigue vers #/journey). */
  onStartJourney(): void;
}

/** Accent de chaque salle (DESIGN §3). */
const ROOM_ACCENT: Record<RoomId, string> = {
  inventions: "var(--gold-400)",
  discoveries: "var(--cyan-300)",
  innovations: "var(--ice-200)",
};

/**
 * Accueil du musée (HA-2) : « l'entrée du musée au bord de l'abysse ».
 * Point focal : le portail du JourneyLauncher. Les salles sont une ligne de liens, pas une grille de cartes.
 */
export function MuseumHome({ services, onStartJourney }: MuseumHomeProps) {
  const { language } = services;
  ensureMuseumMessages(language);
  const lang = language.getLang();
  const t = (key: string) => language.t(key);

  return (
    <div className="ms-home">
      <span className="ms-home__watermark" aria-hidden="true">
        {TIMELINE_END}
      </span>

      <div className="ms-home__intro">
        <p className="ms-home__eyebrow">{t("museum.home.eyebrow")}</p>
        <h1 className="ms-home__title">{t("museum.home.title")}</h1>
        <p className="ms-home__lead">{t("museum.home.lead")}</p>
      </div>

      <div className="ms-home__focal">
        <JourneyLauncher services={services} onLaunch={onStartJourney} />
      </div>

      <nav className="ms-home__rooms" aria-label={t("museum.home.roomsLabel")}>
        <h2 className="ms-home__rooms-title">{t("museum.home.rooms")}</h2>
        <ul className="ms-rooms">
          {museumRooms.map((room, i) => (
            <li key={room.id} style={{ "--room-accent": ROOM_ACCENT[room.id] } as CSSProperties}>
              <a className="ms-room" href={`#/room/${room.id}`}>
                <span className="ms-room__index" aria-hidden="true">
                  0{i + 1}
                </span>
                <span className="ms-room__name">{room.title[lang]}</span>
                <span className="ms-room__intro">{room.intro[lang]}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="ms-home__more">
          <a href="#/rooms">{t("museum.home.allRooms")}</a>
          <span aria-hidden="true"> · </span>
          <a href="#/timeline">{t("museum.home.timeline")}</a>
        </p>
      </nav>
    </div>
  );
}
