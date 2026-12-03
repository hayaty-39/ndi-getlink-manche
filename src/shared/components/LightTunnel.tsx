import type { CSSProperties } from "react";
import "./LightTunnel.css";

const RINGS = 9;
const STREAKS = 18;

export interface LightTunnelProps {
  /** "cruise" : défilement calme · "warp" : saut (tout accélère) · "still" : figé (mouvement réduit). */
  speed?: "cruise" | "warp" | "still";
  /** Teinte des arches : cyan (en ligne, voyage) ou or (hors ligne, portail allumé). */
  tone?: "cyan" | "gold";
  /** Met l'animation en pause (onglet caché). */
  paused?: boolean;
  className?: string;
}

/**
 * Le tunnel de lumière (signature visuelle v2, inspirée d'un tunnel filmé en pose longue) :
 * des arches qui foncent vers le spectateur et des traînées de lumière qui rayonnent du point de fuite.
 * Uniquement transform et opacity, en CSS. Décoratif (aria-hidden).
 */
export function LightTunnel({ speed = "cruise", tone = "cyan", paused = false, className }: LightTunnelProps) {
  return (
    <div
      className={["lt", className].filter(Boolean).join(" ")}
      data-speed={speed}
      data-tone={tone}
      data-paused={paused ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="lt__core" />
      {Array.from({ length: RINGS }, (_, i) => (
        <span key={`r${i}`} className="lt__ring" style={{ "--i": i } as CSSProperties} />
      ))}
      {Array.from({ length: STREAKS }, (_, i) => (
        <span
          key={`s${i}`}
          className="lt__ray"
          style={{ "--a": `${(360 / STREAKS) * i + (i % 3) * 7}deg`, "--i": i } as CSSProperties}
        >
          <span className="lt__streak" />
        </span>
      ))}
    </div>
  );
}
