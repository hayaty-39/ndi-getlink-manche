/**
 * Aperçu isolé du module games avec les mocks de src/shared/mocks (développement uniquement).
 * Le storage mock est en mémoire : la partie est perdue au rechargement (normal ici).
 */
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/unbounded/latin-600.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-600.css";
import "../../../shared/styles/tokens.css";
import "../../../shared/styles/base.css";
import type { Services } from "../../../shared/contracts";
import { createLanguageService } from "../../../shared/i18n";
import { createMockNetwork, createMockOffline, createMockStorage, createMockSync } from "../../../shared/mocks";
import { FaceOffDuel } from "../FaceOffDuel";
import { FamilyChallenge } from "../FamilyChallenge";
import { PartyGames } from "../PartyGames";
import { createSoundService } from "../sound/createSoundService";
import { SoundToggle } from "../SoundToggle";
import { TorchHunt } from "../TorchHunt";
import { TreasureHunt } from "../TreasureHunt";

const sync = createMockSync();
const storage = createMockStorage(sync);
const language = createLanguageService({ storage });
const services: Services = {
  storage,
  sync,
  language,
  network: createMockNetwork("offline"),
  offline: createMockOffline(),
};
// Page de développement uniquement : permet de lire les scores enregistrés depuis la console.
// Sons (ME-8) : coupés par défaut, activés par le bouton « Son » de l'aperçu.
const gameServices = { ...services, sound: createSoundService() };
(window as unknown as { gamesServices: typeof gameServices }).gamesServices = gameServices;

function Preview() {
  const [exits, setExits] = useState(0);
  const games = ["hunt", "quiz", "duel", "torch", "party"] as const;
  type Game = (typeof games)[number];
  const fromHash = games.find((g) => `#${g}` === location.hash);
  const [game, setGame] = useState<Game>(fromHash ?? "hunt");
  return (
    <div style={{ padding: "var(--space-4)" }}>
      <p style={{ display: "flex", gap: "var(--space-3)", alignItems: "center", color: "var(--ink-300)" }}>
        <button type="button" onClick={() => void language.setLang(language.getLang() === "fr" ? "en" : "fr")}>
          FR / EN
        </button>
        <button type="button" onClick={() => setGame(games[(games.indexOf(game) + 1) % games.length] ?? "hunt")}>
          Jeu : {game}
        </button>
        <span>onExit : {exits}</span>
        <SoundToggle services={gameServices} />
      </p>
      {game === "hunt" ? (
        <TreasureHunt services={gameServices} onExit={() => setExits((n) => n + 1)} />
      ) : game === "quiz" ? (
        <FamilyChallenge services={gameServices} onExit={() => setExits((n) => n + 1)} />
      ) : game === "duel" ? (
        <FaceOffDuel services={gameServices} onExit={() => setExits((n) => n + 1)} />
      ) : game === "torch" ? (
        <TorchHunt services={gameServices} onExit={() => setExits((n) => n + 1)} />
      ) : (
        <PartyGames services={gameServices} onExit={() => setExits((n) => n + 1)} />
      )}
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Preview />
    </StrictMode>,
  );
}
