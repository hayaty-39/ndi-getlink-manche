import { useEffect, useState, type CSSProperties } from "react";
import type { AppServices, Lang, ProgressData, ScoreEntry } from "../shared/contracts";
import { museumObjects, museumRooms } from "../content/museum";
import { treasureBadges, treasureRiddles, treasureSecret } from "../content/games";
import { useConnection, useSyncStatus } from "../app/hooks";
import { Icon } from "../shared/components";
import { syncFailureVisible } from "../shared/utils/syncFailure";
import "./PassportRoute.css";

interface Stamp {
  id: string;
  /** Texte du tampon (court). */
  label: string;
  /** Ce qu'il faut faire pour l'obtenir. */
  how: string;
  earned: boolean;
  tone: "gold" | "cyan" | "ice";
  href: string;
}

interface Scores {
  quiz: ScoreEntry[];
  duel: ScoreEntry[];
  party: ScoreEntry[];
}

/** Les tampons sont calculés à partir de la progression et des scores existants : aucune nouvelle donnée. */
function stampsOf(p: ProgressData, scores: Scores, lang: Lang, t: (k: string, v?: Record<string, string | number>) => string): Stamp[] {
  const seen = new Set(p.completedExhibitions);
  const rooms: Stamp[] = museumRooms.map((room, i) => ({
    id: `room-${room.id}`,
    label: room.title[lang],
    how: t("app.passport.howRoom"),
    earned: museumObjects.some((o) => o.roomId === room.id && seen.has(o.id)),
    tone: (["gold", "cyan", "ice"] as const)[i % 3] ?? "gold",
    href: `#/room/${room.id}`,
  }));
  const riddles: Stamp[] = treasureRiddles.map((r) => ({
    id: `riddle-${r.id}`,
    label: treasureBadges[r.id]?.[lang] ?? r.id,
    how: t("app.passport.howRiddle"),
    earned: p.solvedRiddles.includes(r.id),
    tone: "gold",
    href: "#/hunt",
  }));
  const secret: Stamp = {
    id: "secret",
    label: treasureSecret.badge[lang],
    how: t("app.passport.howSecret"),
    earned: treasureRiddles.every((r) => p.solvedRiddles.includes(r.id)),
    tone: "ice",
    href: "#/hunt",
  };
  const quizStamp: Stamp = {
    id: "quiz",
    label: t("app.passport.quizStamp"),
    how: t("app.passport.howQuiz"),
    earned: scores.quiz.length > 0,
    tone: "cyan",
    href: "#/quiz",
  };
  // HA-15 / HA-17 : jeux de Meymate. Duel : un duel terminé ; Fête dans le tunnel : une partie enregistrée.
  const duelStamp: Stamp = {
    id: "duel",
    label: t("app.passport.duelStamp"),
    how: t("app.passport.howDuel"),
    earned: scores.duel.length > 0,
    tone: "ice",
    href: "#/duel",
  };
  const partyStamp: Stamp = {
    id: "party",
    label: t("app.passport.partyStamp"),
    how: t("app.passport.howParty"),
    earned: scores.party.length > 0,
    tone: "gold",
    href: "#/party",
  };
  return [...rooms, ...riddles, quizStamp, duelStamp, partyStamp, secret];
}

function timeOf(ms: number, lang: Lang): string {
  return new Date(ms).toLocaleTimeString(lang === "fr" ? "fr-FR" : "en-GB", { hour: "2-digit", minute: "2-digit" });
}

/**
 * #/passport — Carnet de voyage (brief v2-7) : un tampon par salle visitée, énigme résolue, quiz joué,
 * duel terminé (HA-15) et partie de la Fête dans le tunnel (HA-17).
 * En bas, la synchronisation est visible et honnête : ce qui attend, ce qui est envoyé, et un bouton.
 */
export function PassportRoute({ services }: { services: AppServices }) {
  const { language, storage, sync } = services;
  const { t } = language;
  const lang = language.getLang();
  const connection = useConnection(services);
  const status = useSyncStatus(services);
  const [data, setData] = useState<{ progress: ProgressData; scores: Scores } | null>(null);
  /** Résultat du dernier envoi lancé à la main (ok : nombre d'éléments confirmés par le serveur). */
  const [lastResult, setLastResult] = useState<{ ok: boolean; n: number } | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      storage.getProgress(),
      storage.getScores("quiz"),
      storage.getScores("duel"),
      storage.getScores("party"),
    ]).then(([progress, quiz, duel, party]) => {
      if (alive) setData({ progress, scores: { quiz, duel, party } });
    });
    return () => {
      alive = false;
    };
  }, [storage]);

  // File vidée (par ce bouton ou par l'envoi automatique) : l'ancien résultat n'a plus de sens.
  useEffect(() => {
    if (status.pending === 0 && !status.syncing) setLastResult((r) => (r?.ok === false ? null : r));
  }, [status.pending, status.syncing]);

  if (!data) return <div className="pass" aria-busy="true" />;

  const stamps = stampsOf(data.progress, data.scores, lang, t);
  const earned = stamps.filter((s) => s.earned).length;
  const offline = connection === "offline";

  const syncNow = async () => {
    setLastResult(null);
    const result = await sync.flush();
    setLastResult({ ok: result.ok, n: result.acknowledged.length });
  };

  return (
    <div className="pass">
      <header className="pass__head">
        <p className="pass__eyebrow">{t("app.passport.eyebrow")}</p>
        <h1 className="pass__title">{t("app.passport.title")}</h1>
        <p className="pass__count">
          <span className="pass__big">{earned}</span>
          <span className="pass__of"> / {stamps.length}</span>
          <span className="pass__count-label">{t("app.passport.stamps")}</span>
        </p>
      </header>

      <ul className="pass__grid">
        {stamps.map((s, i) => (
          <li key={s.id} style={{ "--i": i, "--r": `${((i * 37) % 13) - 6}deg` } as CSSProperties}>
            <a
              className="stamp"
              href={s.href}
              data-earned={s.earned ? "true" : "false"}
              data-tone={s.tone}
              aria-label={`${s.label} — ${s.earned ? t("app.passport.got") : s.how}`}
            >
              <svg className="stamp__ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                <circle cx="50" cy="50" r="46" />
                <circle cx="50" cy="50" r="38" />
              </svg>
              <span className="stamp__top" aria-hidden="true">
                {s.earned ? "2046" : "?"}
              </span>
              <span className="stamp__label" aria-hidden="true">
                {s.label}
              </span>
              <span className="stamp__how" aria-hidden="true">
                {s.earned ? t("app.passport.got") : s.how}
              </span>
            </a>
          </li>
        ))}
      </ul>

      <section className="pass__sync" aria-labelledby="pass-sync-title" data-offline={offline ? "true" : "false"}>
        <h2 id="pass-sync-title" className="pass__sync-title">
          {t("app.passport.syncTitle")}
        </h2>
        <p className="pass__sync-state" role="status">
          {status.syncing
            ? t("app.passport.syncing")
            : status.pending > 0
              ? t("app.passport.pending", { n: status.pending })
              : t("app.passport.allSent")}
          {status.lastSyncAt !== null && <> · {t("app.passport.last", { time: timeOf(status.lastSyncAt, lang) })}</>}
        </p>
        <p className="pass__sync-help">{offline ? t("app.passport.offlineHelp") : t("app.passport.onlineHelp")}</p>
        <button
          type="button"
          className="pass__sync-btn"
          onClick={() => void syncNow()}
          disabled={offline || status.syncing || status.pending === 0}
        >
          {t("app.passport.syncNow")}
        </button>
        {lastResult?.ok && <p className="pass__sync-result">{t("app.passport.syncOk", { n: lastResult.n })}</p>}
        {/* KH-9 : l'échec est dit clairement, sans alarme : rien n'est perdu, la file reste sur l'appareil. */}
        {/* Un échec ne se montre que s'il reste quelque chose à envoyer : une file vide n'a rien perdu. */}
        {syncFailureVisible(status, lastResult?.ok ?? null) && (
          <div className="pass__sync-alert" role="alert">
            <Icon name="portal" className="pass__sync-alert-icon" />
            <p className="pass__sync-alert-text">
              <strong>{t("app.passport.syncFailTitle")}</strong>
              <span>{t("app.passport.syncFail")}</span>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
