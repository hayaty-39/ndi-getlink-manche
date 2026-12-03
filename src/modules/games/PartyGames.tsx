/**
 * « Fête dans le tunnel » : l'accueil des jeux à deux sur un seul téléphone (Or contre Cyan).
 * Brief validé par Meymate : concept, une salle de jeux à deux dans le tunnel de lumière, téléphone posé à plat
 * entre les joueurs ; point focal, la carte du jeu disponible (Mémoire du musée) ; moment « wow » dans les jeux,
 * quand une partie se termine (la lumière de l'équipe gagnante traverse l'écran).
 * Course sous la Manche et But dans le tunnel arrivent ensuite (une PR par jeu, chacun testé hors ligne).
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Badge, Button } from "../../shared/components";
import type { GameServices } from "./sound/soundTypes";
import { ensureGamesMessages } from "./games.messages";
import { MemoryGame } from "./MemoryGame";
import "./PartyGames.css";

export interface PartyGamesProps {
  services: GameServices;
  /** Retour à l'écran des jeux de l'application. */
  onExit(): void;
}

type View = "hub" | "memory";

/** Les jeux pas encore prêts : affichés, mais non jouables. */
const SOON = ["race", "goal"] as const;

export function PartyGames({ services, onExit }: PartyGamesProps) {
  const { language } = services;
  ensureGamesMessages(language);
  useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t = (key: string, vars?: Record<string, string | number>) => language.t(`games.${key}`, vars);

  const [view, setView] = useState<View>("hub");
  const back = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const memoryRef = useRef<HTMLButtonElement>(null);

  // Arrivée : focus sur le titre ; retour d'un jeu : focus sur la carte de ce jeu.
  useEffect(() => {
    if (view !== "hub") return;
    if (back.current) memoryRef.current?.focus();
    else headingRef.current?.focus();
  }, [view]);

  if (view === "memory") {
    return (
      <MemoryGame
        services={services}
        onExit={() => {
          back.current = true;
          setView("hub");
        }}
      />
    );
  }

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

        <ul className="gm-party__soon">
          {SOON.map((id) => (
            <li key={id} className="gm-party__soon-item">
              <p className="gm-party__soon-title">{t(`party.${id}.title`)}</p>
              <p className="gm-party__soon-text">{t(`party.${id}.text`)}</p>
              <Badge>{t("party.soon")}</Badge>
            </li>
          ))}
        </ul>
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
