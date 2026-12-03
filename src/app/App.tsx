import { useEffect, useState } from "react";
import type { AppServices } from "../shared/contracts";
import { ConnectionBeacon, LangSwitch } from "../shared/components";
import { JourneyAnnouncements } from "../integration/JourneyAnnouncements";
import { JourneyRoute } from "../integration/JourneyRoute";
import { LivingRoute } from "../integration/LivingRoute";
import { MuseumHomeRoute } from "../integration/MuseumHomeRoute";
import { MuseumRoomsRoute } from "../integration/MuseumRoomsRoute";
import { TimelineRoute } from "../integration/TimelineRoute";
import { routeToHash, useHashRoute, type Route } from "./router";
import "./App.css";

const NAV: Route[] = [
  { name: "home" },
  { name: "rooms" },
  { name: "timeline" },
  { name: "journey" },
  { name: "living" },
  { name: "hunt" },
  { name: "quiz" },
];

function useLang(services: AppServices) {
  const [lang, setLang] = useState(services.language.getLang());
  useEffect(() => services.language.subscribe(setLang), [services]);
  return lang;
}

function useConnection(services: AppServices) {
  const [state, setState] = useState(services.network.getState());
  useEffect(() => services.network.subscribe(setState), [services]);
  return state;
}

export function App({ services }: { services: AppServices }) {
  const route = useHashRoute(services.storage);
  useLang(services); // re-rend à chaque changement de langue
  const connection = useConnection(services);
  const { t } = services.language;

  // La traversée est immersive : plein écran, sans en-tête ni navigation (elle a son bouton « Quitter »).
  // Les annonces d'événements (JourneyAnnouncements) restent visibles sur toutes les pages.
  if (route.name === "journey")
    return (
      <>
        <JourneyRoute services={services} />
        <JourneyAnnouncements services={services} />
      </>
    );

  const title =
    route.name === "room"
      ? t("app.screen.room", { id: route.id })
      : t(`app.screen.${route.name}`);

  return (
    <div className="app">
      <header className="app__header">
        <span className="app__brand">{t("app.title")}</span>
        <div className="app__header-end">
          <ConnectionBeacon
            state={connection}
            label={t("app.net.label")}
            text={t(`app.net.${connection}`)}
          />
          <LangSwitch language={services.language} />
        </div>
      </header>
      <JourneyAnnouncements services={services} />
      <nav className="app__nav" aria-label={t("app.nav.label")}>
        {NAV.map((r) => (
          <a
            key={r.name}
            href={routeToHash(r)}
            aria-current={
              r.name === route.name || (r.name === "rooms" && route.name === "room") ? "page" : undefined
            }
          >
            {t(`app.nav.${r.name}`)}
          </a>
        ))}
      </nav>
      {/* Le Living Museum a son propre fond et ses marges : pas de marge autour. */}
      <main className={route.name === "living" ? "app__main app__main--flush" : "app__main"}>
        {route.name === "home" ? (
          <MuseumHomeRoute services={services} />
        ) : route.name === "rooms" ? (
          <MuseumRoomsRoute services={services} />
        ) : route.name === "room" ? (
          <MuseumRoomsRoute services={services} roomId={route.id} objectId={route.objectId} />
        ) : route.name === "timeline" ? (
          <TimelineRoute services={services} year={route.year} cat={route.cat} />
        ) : route.name === "living" ? (
          <LivingRoute services={services} />
        ) : (
          <div className="app__placeholder">
            {/* Écrans vides : #/hunt et #/quiz attendent la PR d'Oumar (HA-7). */}
            <h1>{title}</h1>
            <p>{t("app.placeholder")}</p>
          </div>
        )}
      </main>
    </div>
  );
}
