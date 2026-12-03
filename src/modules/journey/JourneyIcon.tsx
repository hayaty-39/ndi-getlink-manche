import type { JourneyEventType } from "../../shared/contracts";

/** Icônes SVG maison (grille 24 px, trait 1,5 px, bouts ronds — DESIGN §7). Décoratives. */
const PATHS: Record<JourneyEventType | "demo", string> = {
  ROUGH_SEA:
    "M3 9c2 0 2-2 4.5-2S10 9 12 9s2-2 4.5-2S19 9 21 9M3 15c2 0 2-2 4.5-2s2.5 2 4.5 2 2-2 4.5-2 2.5 2 4.5 2",
  TUNNEL_ENTRY: "M4 20v-9a8 8 0 0 1 16 0v9M8 20v-8a4 4 0 0 1 8 0v8M2 20h20",
  UK_CONTROL: "M9 4h6v5l3 3H6l3-3zM5 15h14v3H5zM4 21h16",
  FRANCE_RETURN: "M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5.5 9.5l2 2M18.5 9.5l-2 2",
  FAMILY_BREAK: "M12 2v2M9 4h6l1 3H8zM8 7h8v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM12 11v4",
  demo: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4",
};

export function JourneyIcon({ name, className = "jr-icon" }: { name: JourneyEventType | "demo"; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
