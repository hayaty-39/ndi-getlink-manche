import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./RouteWarp.css";

const STREAKS = 7;

/**
 * Saut temporel à chaque changement de page (brief v2-2) : quelques traînées de lumière traversent
 * l'écran en 450 ms. Rien au premier affichage ; rien si mouvement réduit (CSS). Décoratif.
 */
export function RouteWarp({ routeKey }: { routeKey: string }) {
  const first = useRef(true);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setRun((n) => n + 1);
  }, [routeKey]);

  if (run === 0) return null;
  return (
    <div key={run} className="warp" aria-hidden="true">
      {Array.from({ length: STREAKS }, (_, i) => (
        <span key={i} className="warp__streak" style={{ "--i": i } as CSSProperties} />
      ))}
    </div>
  );
}
