import type { CSSProperties } from "react";

export interface RelicProps {
  src: string;
  /** Texte alternatif ; vide = décoratif (le titre est déjà affiché à côté). */
  label: string;
  projection: boolean;
  size?: "s" | "l";
}

/**
 * Relique lumineuse (DESIGN §5.3) : le SVG local sert de masque, teinté par --room-accent.
 * Aucune couleur dans les fichiers SVG ni ici : la teinte vient des variables de tokens.css.
 */
export function Relic({ src, label, projection, size = "s" }: RelicProps) {
  return (
    <span
      className={`ms-relic ms-relic--${size}`}
      data-projection={projection ? "true" : "false"}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      style={{ "--ms-relic-src": `url("${src}")` } as CSSProperties}
    />
  );
}
