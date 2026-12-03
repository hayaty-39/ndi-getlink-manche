import { useEffect, useState } from "react";
import type { AppServices } from "../shared/contracts";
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

export function App({ services }: { services: AppServices }) {
  const route = useHashRoute(services.storage);
  useLang(services); // re-rend à chaque changement de langue
  const { t, getLang, setLang } = services.language;

  const title =
    route.name === "room"
      ? t("app.screen.room", { id: route.id })
      : t(`app.screen.${route.name}`);

  return (
    <div className="app">
      <header className="app__header">
        <span className="app__brand">{t("app.title")}</span>
        <button
          type="button"
          className="app__lang"
          aria-label={t("app.lang.switchLabel")}
          onClick={() => void setLang(getLang() === "fr" ? "en" : "fr", "user")}
        >
          {t("app.lang.switch")}
        </button>
      </header>
      <nav className="app__nav" aria-label={t("app.nav.label")}>
        {NAV.map((r) => (
          <a
            key={r.name}
            href={routeToHash(r)}
            aria-current={r.name === route.name ? "page" : undefined}
          >
            {t(`app.nav.${r.name}`)}
          </a>
        ))}
      </nav>
      <main className="app__main">
        {/* Écrans vides : remplacés par les modules à l'intégration (HA-6, HA-7…). */}
        <h1>{title}</h1>
        <p>{t("app.placeholder")}</p>
      </main>
    </div>
  );
}
