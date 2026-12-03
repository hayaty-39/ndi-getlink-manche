import "./components.css";

/** Anneaux : rayon et motif de pointillés (trait doré 1,5 px). */
const RINGS = [
  { r: 46, dash: "3 9" },
  { r: 78, dash: "60 12 4 12" },
  { r: 110, dash: "1 6" },
  { r: 142, dash: "150 20 10 20" },
] as const;

export interface PortalRingsProps {
  /** Les anneaux s'écartent et s'effacent (--dur-base). */
  opening?: boolean;
  /** Met la rotation en pause (onglet caché). */
  paused?: boolean;
  className?: string;
}

/**
 * Le Portail (DESIGN §5.1) : anneaux dorés concentriques en perspective, qui tournent à des vitesses
 * différentes. Seule animation continue de l'écran ; figée si prefers-reduced-motion. Décoratif.
 * Taille réglable avec la variable CSS --ui-portal-size sur le parent.
 */
export function PortalRings({ opening = false, paused = false, className }: PortalRingsProps) {
  return (
    <div
      className={["ui-portal", className].filter(Boolean).join(" ")}
      data-opening={opening ? "true" : "false"}
      data-paused={paused ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="ui-portal__halo" />
      <svg className="ui-portal__svg" viewBox="0 0 320 320" focusable="false">
        {RINGS.map((ring, i) => (
          <g key={ring.r} className={`ui-portal__ring ui-portal__ring--${i + 1}`}>
            <circle cx="160" cy="160" r={ring.r} strokeDasharray={ring.dash} />
          </g>
        ))}
        <circle className="ui-portal__core" cx="160" cy="160" r="7" />
      </svg>
    </div>
  );
}
