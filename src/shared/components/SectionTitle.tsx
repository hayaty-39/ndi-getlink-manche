import type { ReactNode, Ref } from "react";
import "./components.css";

export interface SectionTitleProps {
  as?: "h1" | "h2" | "h3";
  /** Petite ligne en capitales dorées au-dessus du titre. */
  eyebrow?: ReactNode;
  /** Paragraphe d'introduction sous le titre. */
  lead?: ReactNode;
  children: ReactNode;
  /** Pour recevoir le focus après un changement d'écran (tabIndex -1 posé automatiquement). */
  titleRef?: Ref<HTMLHeadingElement>;
  className?: string;
}

/** Titre de section en Instrument Serif (DESIGN §7), avec surtitre et chapeau optionnels. */
export function SectionTitle({ as: Tag = "h2", eyebrow, lead, children, titleRef, className }: SectionTitleProps) {
  return (
    <div className={["ui-title", `ui-title--${Tag}`, className].filter(Boolean).join(" ")}>
      {eyebrow && <p className="ui-title__eyebrow">{eyebrow}</p>}
      <Tag className="ui-title__text" ref={titleRef} tabIndex={titleRef ? -1 : undefined}>
        {children}
      </Tag>
      {lead && <p className="ui-title__lead">{lead}</p>}
    </div>
  );
}
