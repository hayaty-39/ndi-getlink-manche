import { useEffect, useRef, useState } from "react";
import type { AppServices, ConnectionState } from "../shared/contracts";
import { useConnection, useSyncStatus } from "./hooks";
import { LightTunnel } from "../shared/components";
import { syncFailureVisible } from "../shared/utils/syncFailure";
import "./NetworkStage.css";

/** Les premières secondes, la sonde réseau s'installe : pas de spectacle pour l'état initial. */
const SETTLE_MS = 4_000;
/** Durée d'affichage du grand moment (coupure) et du bandeau (retour). */
const BLACKOUT_MS = 3_400;
const RETURN_MS = 5_000;
/** Pas plus d'un grand moment par minute (connexion qui clignote) : ensuite, bandeau seul. */
const COOLDOWN_MS = 60_000;

type Scene = { kind: "blackout" } | { kind: "weak" } | { kind: "return" } | null;

/**
 * La coupure réseau devient un spectacle (brief v2-3).
 * - Passage hors ligne : l'écran s'éteint, « Le réseau s'éteint. Le portail s'allume. », le tunnel s'allume en or.
 * - Connexion faible : bandeau court et rassurant.
 * - Retour du réseau : bandeau qui suit la VRAIE file de synchronisation (jamais de faux succès).
 * Ne bloque jamais l'écran (pointer-events: none) ; annoncé aux lecteurs d'écran (role="status").
 */
export function NetworkStage({ services }: { services: AppServices }) {
  const { t } = services.language;
  const connection = useConnection(services);
  const sync = useSyncStatus(services);
  const [scene, setScene] = useState<Scene>(null);
  const previous = useRef<ConnectionState>(connection);
  const mountedAt = useRef(Date.now());
  const lastBlackout = useRef(0);

  useEffect(() => {
    const before = previous.current;
    previous.current = connection;
    if (before === connection || Date.now() - mountedAt.current < SETTLE_MS) return;

    if (connection === "offline") {
      const now = Date.now();
      const big = now - lastBlackout.current > COOLDOWN_MS;
      if (big) lastBlackout.current = now;
      setScene(big ? { kind: "blackout" } : { kind: "weak" });
    } else if (connection === "degraded") {
      if (before === "online") setScene({ kind: "weak" });
    } else {
      setScene({ kind: "return" });
    }
  }, [connection]);

  useEffect(() => {
    if (!scene) return;
    const id = window.setTimeout(() => setScene(null), scene.kind === "blackout" ? BLACKOUT_MS : RETURN_MS);
    return () => window.clearTimeout(id);
  }, [scene]);

  if (!scene) return <div className="ui-visually-hidden" role="status" />;

  if (scene.kind === "blackout") {
    return (
      <div className="nstage nstage--blackout" role="status">
        <LightTunnel tone="gold" className="nstage__tunnel" />
        <div className="nstage__text">
          <p className="nstage__line nstage__line--1">{t("app.stage.off1")}</p>
          <p className="nstage__line nstage__line--2">{t("app.stage.off2")}</p>
          <p className="nstage__line nstage__line--3">{t("app.stage.off3")}</p>
          {services.network.isSimulated() && <p className="nstage__line nstage__line--3">{t("app.sim.stage")}</p>}
        </div>
      </div>
    );
  }

  // Une ancienne erreur ne compte plus quand la file est vide (rien n'attend, rien n'est perdu).
  const failed = syncFailureVisible(sync);
  const text =
    scene.kind === "weak"
      ? t(connection === "offline" ? "app.stage.offShort" : "app.stage.weak")
      : failed
        ? t("app.stage.backError")
        : sync.syncing || sync.pending > 0
          ? t("app.stage.backPending", { n: sync.pending })
          : t("app.stage.backDone");
  const done = scene.kind === "return" && !sync.syncing && sync.pending === 0;

  return (
    <div className={`nstage nstage--toast nstage--${scene.kind}`} role="status">
      <span className="nstage__dot" data-done={done ? "true" : "false"} aria-hidden="true" />
      <span>
        {scene.kind === "return" && <strong>{t("app.stage.back")} </strong>}
        {services.network.isSimulated() && <em>{t("app.sim.badge")} · </em>}
        {text}
      </span>
    </div>
  );
}
