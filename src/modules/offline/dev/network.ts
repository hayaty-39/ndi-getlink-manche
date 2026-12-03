/**
 * Aperçu du NetworkService réel (développement uniquement).
 * Affiche l'état, l'historique des changements et permet une sonde manuelle.
 */
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import { createNetworkService } from "../network/createNetworkService";

const network = createNetworkService();
const root = document.getElementById("root");
const history: string[] = [];

function render(): void {
  if (!root) return;
  root.innerHTML = `
    <h1>NetworkService</h1>
    <p>navigator.onLine : <strong id="nav"></strong></p>
    <p>État : <strong id="state" role="status" aria-live="polite"></strong></p>
    <p><button type="button" id="probe">Sonder maintenant</button></p>
    <h2>Changements</h2><pre id="history"></pre>`;
  const set = (id: string, text: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set("nav", String(navigator.onLine));
  set("state", network.getState());
  set("history", history.join("\n") || "(aucun)");
  document.getElementById("probe")?.addEventListener("click", async () => {
    const started = performance.now();
    const result = await network.probe();
    history.unshift(`${new Date().toLocaleTimeString()} sonde manuelle -> ${result} (${Math.round(performance.now() - started)} ms)`);
    render();
  });
}

network.subscribe((s) => {
  history.unshift(`${new Date().toLocaleTimeString()} changement -> ${s}`);
  render();
});
window.addEventListener("online", render);
window.addEventListener("offline", render);
render();
