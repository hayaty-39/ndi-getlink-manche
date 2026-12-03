import type { ReactNode } from "react";
import "./components.css";

export interface StateScreenProps {
  /** Phrase principale, courte et positive (ex. « Cette porte ne mène nulle part… pour l'instant. »). */
  title: string;
  /** Explication d'une ligne : ce qui se passe et ce qui est garanti (jamais de message technique). */
  text?: string;
  /** Une ou deux actions pour continuer (liens ou boutons). */
  actions?: ReactNode;
  /** Attente en cours : l'anneau intérieur du portail tourne lentement (figé si mouvement réduit). */
  busy?: boolean;
  /** Niveau du titre (h1 pour une page entière, h2 dans une section). */
  as?: "h1" | "h2" | "p";
  /** Rôle d'annonce pour les lecteurs d'écran (status pour une attente, alert pour une panne). */
  role?: "status" | "alert";
  className?: string;
}

/**
 * KH-9 — écran d'état commun (chargement, page vide, erreur) : le petit portail doré au centre, une phrase claire,
 * une action pour continuer. Jamais d'écran blanc, jamais de message technique.
 */
export function StateScreen({ title, text, actions, busy = false, as = "h1", role, className }: StateScreenProps) {
  const Title = as;
  return (
    <div className={["ui-state", className].filter(Boolean).join(" ")} data-busy={busy ? "true" : "false"} role={role}>
      <span className="ui-state__portal" aria-hidden="true" />
      <Title className="ui-state__title">{title}</Title>
      {text && <p className="ui-state__text">{text}</p>}
      {actions && <div className="ui-state__actions">{actions}</div>}
    </div>
  );
}
