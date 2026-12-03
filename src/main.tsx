import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/unbounded/latin-600.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-600.css";
import "./shared/styles/tokens.css";
import "./shared/styles/base.css";
import "./shared/styles/interactions.css";
import { App } from "./app/App";
import { createAppServices } from "./integration/createAppServices";

const services = createAppServices();
const root = document.getElementById("root");
if (!root) throw new Error("#root introuvable dans index.html");

createRoot(root).render(
  <StrictMode>
    <App services={services} />
  </StrictMode>,
);
