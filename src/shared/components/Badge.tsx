import type { ReactNode } from "react";
import "./components.css";

export interface BadgeProps {
  /** projection : contour pointillé holographique (« Projection fictive »). */
  variant?: "default" | "projection" | "accent";
  children: ReactNode;
}

/** Étiquette courte (DESIGN §7), dont l'étiquette « Projection fictive / Fictional projection ». */
export function Badge({ variant = "default", children }: BadgeProps) {
  return <span className={`ui-badge ui-badge--${variant}`}>{children}</span>;
}
