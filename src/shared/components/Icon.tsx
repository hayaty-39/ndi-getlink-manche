import "./components.css";

/** Jeu d'icônes maison (DESIGN §7) : grille 24 px, trait 1,5 px, bouts ronds. Aucun emoji. */
const PATHS = {
  "arrow-left": "M19 12H5M11 6l-6 6 6 6",
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  "chevron-left": "M15 5l-7 7 7 7",
  "chevron-right": "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6L6 18",
  pause: "M8.5 5v14M15.5 5v14",
  play: "M7.5 5.5v13L18.5 12z",
  duel: "M4 8.5h13M14 5l3.5 3.5L14 12M20 15.5H7M10 12l-3.5 3.5L10 19",
  torch: "M8.5 3.5h7l-1.5 6h-4zM10 9.5h4V20a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5zM12 13v2.5",
  check: "M5 12.5l4.5 4.5L19 7",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z",
  // Navigation (barre du bas sur mobile)
  home: "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5",
  rooms: "M3 9l9-5 9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18",
  timeline: "M3 12h2.5M9.5 12h5M18.5 12H21M5.5 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14.5 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  portal: "M12 6c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6zM12 9.5c2.2 0 4 1.1 4 2.5s-1.8 2.5-4 2.5-4-1.1-4-2.5 1.8-2.5 4-2.5z",
  activities: "M4 5.5A1.5 1.5 0 0 1 5.5 4h4A1.5 1.5 0 0 1 11 5.5v4A1.5 1.5 0 0 1 9.5 11h-4A1.5 1.5 0 0 1 4 9.5zM13 5.5A1.5 1.5 0 0 1 14.5 4h4A1.5 1.5 0 0 1 20 5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 13 9.5zM4 14.5A1.5 1.5 0 0 1 5.5 13h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 9.5 20h-4A1.5 1.5 0 0 1 4 18.5zM16.5 13v7M13 16.5h7",
  relic: "M8 20h8M10 20v-3h4v3M12 17V9M9 6.5a3 3 0 1 1 6 0c0 1.5-1.3 2.5-3 2.5S9 8 9 6.5z",
  treasure: "M4 10h16v9H4zM4 10l2-5h12l2 5M10 13h4",
  passport: "M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11zM6.5 3.5v17M12.5 8a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM10 16.5h5",
  quiz: "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
} as const;

export type IconName = keyof typeof PATHS;

export interface IconProps {
  name: IconName;
  /** Taille en px (défaut 20). */
  size?: number;
  /** Texte pour les lecteurs d'écran ; absent = décorative (aria-hidden). */
  label?: string;
  className?: string;
}

export function Icon({ name, size = 20, label, className }: IconProps) {
  return (
    <svg
      className={["ui-icon", className].filter(Boolean).join(" ")}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
