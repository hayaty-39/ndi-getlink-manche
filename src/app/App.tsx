import { useEffect, useRef, useState } from "react";
import type { AppServices } from "../shared/contracts";
import { ConnectionBeacon, LangSwitch, LightTunnel } from "../shared/components";
import { HuntRoute } from "../integration/HuntRoute";
import { JourneyAnnouncements } from "../integration/JourneyAnnouncements";
import { JourneyRoute } from "../integration/JourneyRoute";
import { LivingRoute } from "../integration/LivingRoute";
import { MuseumHomeRoute } from "../integration/MuseumHomeRoute";
import { MuseumRoomsRoute } from "../integration/MuseumRoomsRoute";
import { DemoRoute } from "../integration/DemoRoute";
import { DuelRoute } from "../integration/DuelRoute";
import { JuryTourBar } from "../integration/JuryTourBar";
import { PassportRoute } from "../integration/PassportRoute";
import { PlayRoute } from "../integration/PlayRoute";
import { QuizRoute } from "../integration/QuizRoute";
import { TimelineRoute } from "../integration/TimelineRoute";
import { PartyRoute } from "../integration/PartyRoute";
import { AppNav } from "./AppNav";
import { CrashBoundary } from "./CrashBoundary";
import { CrossingBar } from "./CrossingBar";
import { watchFreshVersion } from "./freshVersion";
import { useConnection, useLang, useMediaQuery } from "./hooks";
import { NetworkStage } from "./NetworkStage";
import { PortalIntro } from "./PortalIntro";
import { RouteWarp } from "./RouteWarp";
import { routeToHash, useHashRoute, type Route } from "./router";
import { TabBar } from "./TabBar";
import "./App.css";

function Page({ route, services }: { route: Route; services: AppServices }) {
  switch (route.name) {
    case "home":
      return <MuseumHomeRoute services={services} />;
    case "rooms":
      return <MuseumRoomsRoute services={services} />;
    case "room":
      return <MuseumRoomsRoute services={services} roomId={route.id} objectId={route.objectId} />;
    case "timeline":
      return <TimelineRoute services={services} year={route.year} cat={route.cat} />;
    case "living":
      return <LivingRoute services={services} />;
    case "hunt":
      return <HuntRoute services={services} />;
    case "quiz":
      return <QuizRoute services={services} />;
    case "play":
      return <PlayRoute services={services} />;
    case "passport":
      return <PassportRoute services={services} />;
    case "duel":
      return <DuelRoute services={services} />;
    case "party":
      return <PartyRoute services={services} />;
    case "demo":
      return <DemoRoute services={services} />;
    case "journey":
      return <JourneyRoute services={services} />;
  }
}

export function App({ services }: { services: AppServices }) {
  const route = useHashRoute(services.storage);
  useLang(services); // re-rend à chaque changement de langue
  const connection = useConnection(services);
  // Sur mobile, l'en-tête tient sur une ligne : la balise montre un mot court (le nom complet reste lu).
  const compact = useMediaQuery("(max-width: 899px)");
  const { t } = services.language;

  // Page d'entrée « portail » à chaque ouverture de l'application (brief v2-1).
  const [entered, setEntered] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    if (entered) shell.removeAttribute("inert");
    else shell.setAttribute("inert", "");
  }, [entered]);

  // HA-16 : une nouvelle version déployée remplace l'ancienne pendant la page d'entrée, jamais en pleine visite.
  const enteredRef = useRef(entered);
  enteredRef.current = entered;
  useEffect(() => watchFreshVersion(() => !enteredRef.current), []);

  const overlays = (
    <>
      {!entered && <PortalIntro services={services} onEnter={() => setEntered(true)} />}
      {entered && <NetworkStage services={services} />}
      {/* HA-14 : la carte de la démo guidée suit le jury sur toutes les pages. */}
      {entered && <JuryTourBar services={services} raised={route.name !== "journey"} />}
      <RouteWarp routeKey={route.name} />
    </>
  );

  // La traversée est immersive : plein écran, sans en-tête ni navigation (elle a son bouton « Quitter »).
  // Les annonces d'événements (JourneyAnnouncements) restent visibles sur toutes les pages.
  if (route.name === "journey")
    return (
      <>
        <div ref={shellRef}>
          <CrashBoundary language={services.language}>
            <JourneyRoute services={services} />
          </CrashBoundary>
          <JourneyAnnouncements services={services} />
        </div>
        {overlays}
      </>
    );

  return (
    <>
      <div ref={shellRef} className="app">
        {/* KH-6 : le tunnel de lumière, figé et très discret, sert de fond commun à tous les écrans
            (le Living Museum a son propre fond). */}
        {route.name !== "living" && <LightTunnel speed="still" tone="cyan" className="app__backdrop" />}
        <header className="app__header">
          <a className="app__brand" href="#/" aria-label={t("app.title")}>
            <span className="app__brand-mark" aria-hidden="true" />
            Time Portal <span className="app__brand-year">2046</span>
          </a>
          {/* Ordinateur : les 4 portes dans l'en-tête. Mobile (< 900 px) : barre du bas de Khadije (TabBar). */}
          {!compact && <AppNav route={route} language={services.language} />}
          <div className="app__header-end">
            <ConnectionBeacon
              state={connection}
              label={t("app.net.label")}
              text={t(compact ? `app.net.short.${connection}` : `app.net.${connection}`)}
            />
            {services.network.isSimulated() && (
              <a className="app__sim" href="#/demo" title={t("app.sim.title")}>
                {t("app.sim.badge")}
              </a>
            )}
            <LangSwitch language={services.language} />
          </div>
        </header>
        <CrossingBar services={services} />
        <JourneyAnnouncements services={services} />
        {/* Le Living Museum a son propre fond et ses marges : pas de marge autour. */}
        <main className={route.name === "living" ? "app__main app__main--flush" : "app__main"}>
          <div key={route.name} className="app__main--enter">
            {/* KH-9 : un écran qui plante affiche le portail et « Retour au musée », jamais un écran blanc. */}
            <CrashBoundary key={routeToHash(route)} language={services.language}>
              <Page route={route} services={services} />
            </CrashBoundary>
          </div>
        </main>
        <TabBar route={route} language={services.language} />
      </div>
      {overlays}
    </>
  );
}
