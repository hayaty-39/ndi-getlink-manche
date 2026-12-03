/** Aperçu isolé du Living Museum avec les mocks de src/shared/mocks (développement uniquement). */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/unbounded/latin-600.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-600.css";
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import type { Services } from "../../../shared/contracts";
import { createLanguageService } from "../../../shared/i18n";
import {
  createMockNetwork,
  createMockOffline,
  createMockStorage,
  createMockSync,
} from "../../../shared/mocks";
import { LivingMuseum } from "../LivingMuseum";

const sync = createMockSync();
const storage = createMockStorage(sync);
const language = createLanguageService({ storage });
const services: Services = {
  storage,
  network: createMockNetwork(),
  sync,
  offline: createMockOffline(),
  language,
};

const root = document.getElementById("root");
if (!root) throw new Error("#root introuvable");
createRoot(root).render(
  <StrictMode>
    <LivingMuseum services={services} />
    <button
      type="button"
      style={{ position: "fixed", top: 0, right: 0, zIndex: 10 }}
      onClick={() => void language.setLang(language.getLang() === "fr" ? "en" : "fr")}
    >
      DEV FR/EN
    </button>
  </StrictMode>,
);
