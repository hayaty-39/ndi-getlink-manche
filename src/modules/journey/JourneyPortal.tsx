/**
 * Portail de la traversée : anneaux dorés concentriques vus en perspective.
 * Fermé (resserré) avant le départ, ouvert (écarté) pendant la traversée.
 * Seule animation continue de l'écran : la rotation lente des anneaux (en pause si l'onglet est caché).
 * Décoratif : aria-hidden.
 */
const RINGS = [
  { r: 58, dash: "2 10" },
  { r: 92, dash: "40 14 6 14" },
  { r: 126, dash: "1 7" },
  { r: 160, dash: "120 18 12 18" },
] as const;

export function JourneyPortal({ open, paused }: { open: boolean; paused: boolean }) {
  return (
    <div
      className="jr-portal"
      data-open={open ? "true" : "false"}
      data-paused={paused ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="jr-portal__halo" />
      <svg className="jr-portal__svg" viewBox="0 0 400 400" focusable="false">
        {RINGS.map((ring, i) => (
          <g key={ring.r} className={`jr-portal__spread jr-portal__spread--${i + 1}`}>
            <circle
              className={`jr-portal__ring jr-portal__ring--${i + 1}`}
              cx="200"
              cy="200"
              r={ring.r}
              strokeDasharray={ring.dash}
            />
          </g>
        ))}
        <circle className="jr-portal__core" cx="200" cy="200" r="10" />
      </svg>
    </div>
  );
}
