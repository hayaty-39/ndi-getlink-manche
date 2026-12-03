/**
 * Aperçu du StorageService réel (développement uniquement).
 * La file de sync est le MOCK partagé : il garde les éléments en mémoire et n'envoie rien.
 */
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import type { ScoreEntry } from "../../../shared/contracts";
import { createMockSync } from "../../../shared/mocks";
import { createIdbStorage } from "../storage/createIdbStorage";

const sync = createMockSync();
const storage = createIdbStorage({ sync });
const root = document.getElementById("root");

async function render(message = ""): Promise<void> {
  if (!root) return;
  const [progress, scores, prefs] = await Promise.all([
    storage.getProgress(),
    storage.getScores(),
    storage.getPreferences(),
  ]);
  root.innerHTML = `
    <h1>StorageService (IndexedDB "timeportal")</h1>
    <p>
      <button data-action="riddle">+ énigme résolue</button>
      <button data-action="points">+20 points trésor</button>
      <button data-action="score">+ score quiz</button>
      <button data-action="lang">Basculer la langue</button>
    </p>
    <p role="status" aria-live="polite" id="msg"></p>
    <h2>progress</h2><pre id="progress"></pre>
    <h2>scores (${scores.length})</h2><pre id="scores"></pre>
    <h2>prefs</h2><pre id="prefs"></pre>
    <h2>file de sync (mock, mémoire, perdue au F5)</h2><pre id="queue"></pre>`;
  const set = (id: string, value: unknown) => {
    const el = document.getElementById(id);
    if (el) el.textContent = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  };
  set("msg", message);
  set("progress", progress);
  set("scores", scores);
  set("prefs", prefs);
  set("queue", sync.getQueue().map((i) => `${i.kind} ${i.id}`).join("\n") || "(vide)");
}

root?.addEventListener("click", async (e) => {
  const action = (e.target as HTMLElement).closest("button")?.dataset.action;
  if (!action) return;
  try {
    const p = await storage.getProgress();
    if (action === "riddle") {
      await storage.updateProgress({ solvedRiddles: [...p.solvedRiddles, `r${p.solvedRiddles.length + 1}`] });
    } else if (action === "points") {
      await storage.updateProgress({ treasurePoints: p.treasurePoints + 20 });
    } else if (action === "score") {
      const entry: ScoreEntry = {
        id: crypto.randomUUID(),
        game: "quiz",
        label: "Équipe test",
        score: 50,
        correct: 3,
        total: 6,
        durationMs: 30_000,
        lang: (await storage.getPreferences()).lang,
        createdAt: Date.now(),
      };
      await storage.addScore(entry);
    } else if (action === "lang") {
      const { lang } = await storage.getPreferences();
      await storage.setPreferences({ lang: lang === "fr" ? "en" : "fr" });
    }
    await render(`OK : ${action}`);
  } catch (err) {
    await render(`Erreur : ${err instanceof Error ? err.message : String(err)}`);
  }
});

void render().catch((err: unknown) => {
  if (root) root.textContent = `Erreur d'ouverture IndexedDB : ${String(err)}`;
});
