import type { ConnectionState } from "../../shared/contracts";

/**
 * Balise de connexion (DESIGN §5.6) : cyan en ligne, dorée hors ligne, orangée si dégradée.
 * Pulse quelques fois à chaque changement d'état (pas en continu : une seule animation continue par écran).
 * Le texte est annoncé aux lecteurs d'écran (role="status", donc aria-live="polite").
 * En attendant le ConnectionBeacon partagé de Hayaty (HA-2b).
 */
export function ConnectionSignal({
  state,
  label,
  text,
}: {
  state: ConnectionState;
  label: string;
  text: string;
}) {
  return (
    <div className="jr-signal" data-state={state} role="status">
      <span key={state} className="jr-signal__dot" aria-hidden="true" />
      <span className="jr-visually-hidden">{label} : </span>
      <span className="jr-signal__text">{text}</span>
    </div>
  );
}
