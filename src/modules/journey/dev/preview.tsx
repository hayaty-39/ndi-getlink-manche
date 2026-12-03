/**
 * Aperçu isolé du module journey avec les mocks de src/shared/mocks (développement uniquement).
 * Utilise le VRAI createJourneyController (durée raccourcie à 60 s) pour voir l'horloge tourner.
 * Les boutons du bas simulent l'état réseau et la langue : ce n'est pas le panneau démo (KH-3).
 */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/unbounded/latin-600.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-600.css";
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import type { AppServices, ConnectionState } from "../../../shared/contracts";
import { createLanguageService } from "../../../shared/i18n";
import {
  createMockNetwork,
  createMockOffline,
  createMockStorage,
  createMockSync,
} from "../../../shared/mocks";
import { createJourneyController } from "../createJourneyController";
import { JourneyExperience } from "../JourneyExperience";

const sync = createMockSync();
const storage = createMockStorage(sync);
const network = createMockNetwork("online");
const offline = createMockOffline();
const language = createLanguageService({ storage });
const journey = createJourneyController({ language, network }, { durationMs: 60_000 });
const services: AppServices = { storage, network, sync, offline, language, journey };

function DevBar() {
  const [log, setLog] = useState<string[]>([]);
  useEffect(
    () => journey.onEvent((e) => setLog((l) => [`${e.type} (${e.source})`, ...l].slice(0, 5))),
    [],
  );
  const states: ConnectionState[] = ["online", "degraded", "offline"];
  return (
    <aside
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        maxWidth: "50vw",
        opacity: 0.85,
        padding: "var(--space-2)",
        background: "var(--abyss-950)",
        border: "1px solid var(--border)",
        fontSize: "12px",
        zIndex: 10,
      }}
    >
      DEV ·{" "}
      {states.map((s) => (
        <button key={s} type="button" onClick={() => network.setState(s)}>
          {s}
        </button>
      ))}{" "}
      <button
        type="button"
        onClick={() => void language.setLang(language.getLang() === "fr" ? "en" : "fr")}
      >
        FR/EN
      </button>
      <div>{log.join(" · ")}</div>
    </aside>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("#root introuvable");
createRoot(root).render(
  <StrictMode>
    <JourneyExperience
      services={services}
      onExit={() => console.info("[preview] onExit")}
      onOpenActivity={(t) => console.info("[preview] onOpenActivity", t)}
    />
    <DevBar />
  </StrictMode>,
);
