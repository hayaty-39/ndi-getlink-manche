/**
 * Aperçu de l'OfflineService réel (développement uniquement).
 */
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import { createOfflineService } from "../offline/createOfflineService";

const offline = createOfflineService();
const root = document.getElementById("root");

function render(): void {
  if (!root) return;
  const s = offline.getStatus();
  root.innerHTML = `
    <h1>OfflineService</h1>
    <p>Contrôlée par un SW : <strong id="ctrl"></strong></p>
    <p>État : <strong id="state" role="status" aria-live="polite"></strong></p>
    <p><button type="button" id="prepare">Vérifier (prepare)</button></p>
    <pre id="detail"></pre>`;
  const set = (id: string, text: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set("ctrl", String(Boolean(navigator.serviceWorker?.controller)));
  set("state", s.state);
  set("detail", JSON.stringify(s, null, 2));
  document.getElementById("prepare")?.addEventListener("click", () => void offline.prepare());
}

offline.subscribe(render);
render();
void offline.prepare();
