/**
 * « Fête dans le tunnel » : l'accueil des jeux à deux sur un seul téléphone (Or contre Cyan).
 * Brief validé par Meymate : concept, une salle de jeux à deux dans le tunnel de lumière, téléphone posé à plat
 * entre les joueurs ; point focal, la carte du jeu vedette (Mémoire du musée) ; moment « wow » dans les jeux,
 * quand une partie se termine (la lumière de l'équipe gagnante traverse l'écran).
 * Jouables : Mémoire du musée, Course sous la Manche et But dans le tunnel (repris par Khadije le 04/12).
 * Au retour d'un jeu, le focus revient sur la carte de ce jeu.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "../../shared/components";
import type { GameServices } from "./sound/soundTypes";
import { ensureGamesMessages } from "./games.messages";
import { GoalGame } from "./GoalGame";
import { MemoryGame } from "./MemoryGame";
import { RaceGame } from "./RaceGame";
import "./PartyGames.css";

export interface PartyGamesProps {
  services: GameServices;
  /** Retour à l'écran des jeux de l'application. */
  onExit(): void;
}

type Game = "memory" | "race" | "goal";
type View = "hub" | Game;

export function PartyGames({ services, onExit }: PartyGamesProps) {
  const { language } = services;
  ensureGamesMessages(language);
  useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t = (key: string, vars?: Record<string, string | number>) => language.t(`games.${key}`, vars);

  const [view, setView] = useState<View>("hub");
  /** Dernier jeu joué : au retour, le focus revient sur sa carte. */
  const lastGame = useRef<Game | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const memoryRef = useRef<HTMLButtonElement>(null);
  const raceRef = useRef<HTMLButtonElement>(null);
  const goalRef = useRef<HTMLButtonElement>(null);

  // Arrivée : focus sur le titre ; retour d'un jeu : focus sur la carte de ce jeu.
  useEffect(() => {
    if (view !== "hub") return;
    if (lastGame.current === "memory") memoryRef.current?.focus();
    else if (lastGame.current === "race") raceRef.current?.focus();
    else if (lastGame.current === "goal") goalRef.current?.focus();
    else headingRef.current?.focus();
  }, [view]);

  const backFrom = (game: Game) => () => {
    lastGame.current = game;
    setView("hub");
  };

  if (view === "memory") return <MemoryGame services={services} onExit={backFrom("memory")} />;
  if (view === "race") return <RaceGame services={services} onExit={backFrom("race")} />;
  if (view === "goal") return <GoalGame services={services} onExit={backFrom("goal")} />;

  return (
    <div className="gm-party">
      <header className="gm-party__header">
        <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
          {t("party.exit")}
        </Button>
      </header>

      <div className="gm-party__intro">
        <p className="gm-party__eyebrow">{t("party.eyebrow")}</p>
        <h1 className="gm-party__title" ref={headingRef} tabIndex={-1}>
          {t("party.title")}
        </h1>
        <p className="gm-party__lead">{t("party.lead")}</p>
      </div>

      <section className="gm-party__games" aria-labelledby="gm-party-games">
        <h2 className="ui-visually-hidden" id="gm-party-games">
          {t("party.gamesLabel")}
        </h2>

        <button ref={memoryRef} type="button" className="gm-party__feature" onClick={() => setView("memory")}>
          <span className="gm-party__art" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} className="gm-party__art-card" data-lit={ART_LIT[i]} />
            ))}
          </span>
          <span className="gm-party__feature-text">
            <span className="gm-party__feature-title">{t("party.memory.title")}</span>
            <span className="gm-party__feature-lead">{t("party.memory.text")}</span>
            <span className="gm-party__meta">{t("party.memory.meta")}</span>
          </span>
        </button>

        <div className="gm-party__more">
          <button ref={raceRef} type="button" className="gm-party__game" onClick={() => setView("race")}>
            <span className="gm-party__lanes" aria-hidden="true">
              <span className="gm-party__lane" data-player="0" />
              <span className="gm-party__lane" data-player="1" />
            </span>
            <span className="gm-party__game-title">{t("party.race.title")}</span>
            <span className="gm-party__game-lead">{t("party.race.text")}</span>
            <span className="gm-party__meta">{t("party.race.meta")}</span>
          </button>

          <button ref={goalRef} type="button" className="gm-party__game" onClick={() => setView("goal")}>
            <svg className="gm-party__pitch" viewBox="0 0 120 40" aria-hidden="true" focusable="false">
              <rect className="gm-party__pitch-field" x="7" y="1" width="106" height="38" rx="4" />
              <line className="gm-party__pitch-line" x1="60" y1="1" x2="60" y2="39" />
              <rect className="gm-party__pitch-net" data-player="0" x="2" y="13" width="5" height="14" />
              <rect className="gm-party__pitch-net" data-player="1" x="113" y="13" width="5" height="14" />
              <circle className="gm-party__pitch-ball" cx="68" cy="20" r="4" />
            </svg>
            <span className="gm-party__game-title">{t("party.goal.title")}</span>
            <span className="gm-party__game-lead">{t("party.goal.text")}</span>
            <span className="gm-party__meta">{t("party.goal.meta")}</span>
          </button>
        </div>
      </section>
    </div>
  );
}

/** Dessin de la carte « Mémoire » : une paire trouvée par Or, une par Cyan, le reste face cachée. */
const ART_LIT: readonly ("0" | "1" | undefined)[] = [
  undefined, "0", undefined, undefined,
  undefined, undefined, "1", undefined,
  "0", undefined, undefined, undefined,
  undefined, undefined, undefined, "1",
];
