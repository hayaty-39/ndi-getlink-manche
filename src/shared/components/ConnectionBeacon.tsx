import type { ConnectionState } from "../contracts";
import "./components.css";

export interface ConnectionBeaconProps {
  state: ConnectionState;
  /** Nom de l'indicateur pour les lecteurs d'écran (ex. « État de la connexion »). */
  label: string;
  /** Texte visible, toujours positif (ex. « Hors ligne : tout reste disponible »). */
  text: string;
}

/**
 * Balise de connexion (DESIGN §5.6) : cyan en ligne, dorée hors ligne, orangée si dégradée.
 * Pulse quelques fois à chaque changement d'état (jamais en continu). Annoncée via role="status".
 */
export function ConnectionBeacon({ state, label, text }: ConnectionBeaconProps) {
  return (
    <div className="ui-beacon" data-state={state} role="status">
      <span key={state} className="ui-beacon__dot" aria-hidden="true" />
      <span className="ui-visually-hidden">{label} : </span>
      <span className="ui-beacon__text">{text}</span>
    </div>
  );
}
