import type { CSSProperties, ReactNode } from "react";
import "./components.css";

export interface CardProps {
  as?: "div" | "article" | "li" | "section";
  /** Couleur d'accent (variable CSS, ex. "var(--cyan-300)") : liseré à gauche. */
  accent?: string;
  /** Projection : liseré en pointillés (hologramme). */
  projection?: boolean;
  children: ReactNode;
  className?: string;
}

/** Carte du système (DESIGN §7) : surface + bordure fine, liseré d'accent optionnel. */
export function Card({ as: Tag = "div", accent, projection = false, children, className }: CardProps) {
  return (
    <Tag
      className={["ui-card", accent ? "ui-card--accent" : "", className].filter(Boolean).join(" ")}
      data-projection={projection ? "true" : undefined}
      style={accent ? ({ "--ui-accent": accent } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
