import { useEffect, useState } from "react";
import type { JourneyEventType } from "../../shared/contracts";
import { LightTunnel } from "../../shared/components";
import { JourneyIcon } from "./JourneyIcon";
import { journeyMessages } from "./journey.messages";
import "./JourneyScene.css";

/** Durée d'une scène (puis l'annonce prend le relais). */
export const SCENE_MS = 1_600;
/** Le tableau de gare bascule après ce délai. */
const FLIP_AT_MS = 450;
/** Décalage entre deux lettres qui tournent. */
const LETTER_STEP_MS = 30;

type Board = { from: string; to: string };

/** Tableau d'affichage de gare : la phrase de départ et celle d'arrivée (les deux langues, depuis journey.messages). */
function boardFor(type: JourneyEventType): Board | null {
  if (type === "UK_CONTROL") return { from: journeyMessages.fr["board.uk"], to: journeyMessages.en["board.uk"] };
  if (type === "FRANCE_RETURN") return { from: journeyMessages.en["board.fr"], to: journeyMessages.fr["board.fr"] };
  return null;
}

/** Les lettres basculent une à une, comme les palettes d'un tableau de gare (mot par mot, sans couper un mot). */
function SplitFlap({ board, reduced }: { board: Board; reduced: boolean }) {
  const [flipped, setFlipped] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setFlipped(true), FLIP_AT_MS);
    return () => clearTimeout(timer);
  }, [reduced]);

  const text = flipped ? board.to : board.from;
  let index = 0;
  return (
    <p className="jr-sc__board" key={flipped ? "to" : "from"}>
      {text.split(" ").map((word, w) => (
        <span key={w} className="jr-sc__word">
          {Array.from(word).map((char) => {
            const i = index++;
            return (
              <span
                key={i}
                className="jr-sc__flap"
                data-flip={flipped && !reduced ? "true" : "false"}
                style={{ animationDelay: `${i * LETTER_STEP_MS}ms` }}
              >
                {char}
              </span>
            );
          })}
        </span>
      ))}
    </p>
  );
}

/**
 * KH-7 : les 5 événements deviennent des scènes plein écran de 1,6 s, sur toutes les pages.
 * Décor uniquement (aria-hidden, aucun clic bloqué) : la phrase est donnée par l'annonce (JourneyAnnouncer).
 * Remous : l'eau monte par le bas · Tunnel : plongée dans le tunnel de lumière · Contrôle : tampon + tableau de gare
 * · Retour : lever de soleil + tableau de gare · Pause : la lanterne s'allume.
 * Mouvement réduit : fondu simple, sans eau qui bouge ni lettres qui tournent.
 */
export function JourneyScene({ type, reduced }: { type: JourneyEventType; reduced: boolean }) {
  const board = boardFor(type);
  return (
    <div className="jr-sc" data-event={type} aria-hidden="true">
      {type === "ROUGH_SEA" && (
        <div className="jr-sc__water">
          <svg className="jr-sc__wave jr-sc__wave--back" viewBox="0 0 1200 200" preserveAspectRatio="none">
            <path d="M0 60 Q150 10 300 60 T600 60 T900 60 T1200 60 V200 H0Z" />
          </svg>
          <svg className="jr-sc__wave jr-sc__wave--front" viewBox="0 0 1200 200" preserveAspectRatio="none">
            <path d="M0 80 Q150 30 300 80 T600 80 T900 80 T1200 80 V200 H0Z" />
          </svg>
        </div>
      )}

      {type === "TUNNEL_ENTRY" && (
        <div className="jr-sc__tunnel">
          <LightTunnel speed={reduced ? "still" : "warp"} tone="cyan" />
        </div>
      )}

      {type === "UK_CONTROL" && (
        <div className="jr-sc__center">
          <div className="jr-sc__stamp">{journeyMessages.en["stamp.title"]}</div>
          {board && <SplitFlap board={board} reduced={reduced} />}
        </div>
      )}

      {type === "FRANCE_RETURN" && (
        <>
          <div className="jr-sc__sky" />
          <div className="jr-sc__sun" />
          <div className="jr-sc__center jr-sc__center--high">
            {board && <SplitFlap board={board} reduced={reduced} />}
          </div>
        </>
      )}

      {type === "FAMILY_BREAK" && (
        <div className="jr-sc__center">
          <div className="jr-sc__lantern">
            <JourneyIcon name="FAMILY_BREAK" className="jr-sc__lantern-icon" />
          </div>
        </div>
      )}
    </div>
  );
}
