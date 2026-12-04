import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { JOURNEY_TIMELINE } from "./journeyTimeline";
import { farthestPosition, isReturning, routePosition } from "./tunnelRoute";
import "./JourneyTunnelMap.css";

/**
 * Trajet de la navette dans le schéma (viewBox 360 × 150) : terminal de Coquelles → tunnel sous la mer → Folkestone.
 * Le tube plonge sur la terre ferme, passe sous le fond marin (dans la craie), puis remonte côté anglais.
 */
const ROUTE_D = "M 16 58 L 34 58 C 48 60, 54 98, 96 104 L 264 104 C 306 98, 310 56, 324 50 L 344 50";
/** La mer s'étend entre ces deux abscisses du schéma : la navette est « sous la mer » entre elles. */
const SEA_X: readonly [number, number] = [60, 300];

interface Point {
  x: number;
  y: number;
}

export interface JourneyTunnelMapProps {
  /** Progression de la traversée (0 → 1). */
  progress: number;
  /** Noms des lieux, déjà traduits. */
  labels: { france: string; uk: string; sea: string };
}

/**
 * Coupe du vrai tunnel sous la Manche (schéma de principe, pas à l'échelle) : la mer, la craie sous le fond marin,
 * le tunnel entre Coquelles et Folkestone. La navette dorée suit la progression (aller-retour), le tunnel déjà parcouru
 * s'allume et chaque événement s'allume à son endroit. Décoratif : la progression est lue par la barre parente.
 */
export function JourneyTunnelMap({ progress, labels }: JourneyTunnelMapProps) {
  const routeRef = useRef<SVGPathElement>(null);
  const [geometry, setGeometry] = useState<{ length: number; markers: Point[] } | null>(null);

  // Longueur du trajet et position des 5 événements : calculées une fois, depuis le tracé SVG.
  useLayoutEffect(() => {
    const path = routeRef.current;
    if (!path || typeof path.getTotalLength !== "function") return;
    const length = path.getTotalLength();
    const markers = JOURNEY_TIMELINE.map((step) => {
      const p = path.getPointAtLength(routePosition(step.at) * length);
      return { x: p.x, y: p.y };
    });
    setGeometry({ length, markers });
  }, []);

  const u = routePosition(progress);
  const returning = isReturning(progress);
  let underSea = false;
  let shuttle: CSSProperties | undefined;
  const path = routeRef.current;
  if (geometry && path) {
    const at = path.getPointAtLength(u * geometry.length);
    const ahead = path.getPointAtLength(Math.min(geometry.length, u * geometry.length + 1));
    const behind = path.getPointAtLength(Math.max(0, u * geometry.length - 1));
    const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
    underSea = at.x > SEA_X[0] && at.x < SEA_X[1];
    shuttle = {
      transform: `translate(${at.x}px, ${at.y}px) rotate(${angle}deg) scaleX(${returning ? -1 : 1})`,
    };
  }

  return (
    <svg
      className="jr-map"
      viewBox="0 0 360 150"
      data-under={underSea ? "true" : "false"}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="jr-map-sea">
          <path d="M60 58 L300 58 L276 86 L84 86 Z" />
        </clipPath>
      </defs>

      {/* Terre, fond marin et craie (un seul bloc), puis la mer par-dessus. */}
      <path className="jr-map__ground" d="M0 58 H60 L84 86 H276 L300 50 H360 V150 H0 Z" />
      <path className="jr-map__strata" d="M84 96 H276 M70 124 H290 M40 140 H320" />
      <path className="jr-map__sea" d="M60 58 L300 58 L276 86 L84 86 Z" />
      <path className="jr-map__sea-dark" d="M60 58 L300 58 L276 86 L84 86 Z" />
      <g clipPath="url(#jr-map-sea)">
        <path
          className="jr-map__wave"
          d="M40 60 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"
        />
      </g>
      <text className="jr-map__sea-label" x="180" y="76" textAnchor="middle">
        {labels.sea}
      </text>

      {/* Le tunnel : le tube, puis la partie déjà parcourue, allumée en or. */}
      <path ref={routeRef} className="jr-map__tube" d={ROUTE_D} />
      <path
        className="jr-map__lit"
        d={ROUTE_D}
        pathLength={1}
        style={{ strokeDasharray: `${farthestPosition(progress)} 1` }}
      />

      {/* Les 5 événements, à leur endroit du trajet. */}
      {geometry?.markers.map((m, i) => (
        <circle
          key={JOURNEY_TIMELINE[i]!.type}
          className="jr-map__marker"
          data-passed={progress >= JOURNEY_TIMELINE[i]!.at ? "true" : "false"}
          cx={m.x}
          cy={m.y}
          r={3.2}
        />
      ))}

      {/* La navette. */}
      {shuttle && (
        <g className="jr-map__shuttle" style={shuttle}>
          <rect x="-9" y="-4" width="18" height="8" rx="3" />
          <path d="M-5 -1 H-2 M1 -1 H4" />
        </g>
      )}

      <text className="jr-map__place" x="4" y="44">
        {labels.france}
      </text>
      <text className="jr-map__place" x="356" y="38" textAnchor="end">
        {labels.uk}
      </text>
    </svg>
  );
}
