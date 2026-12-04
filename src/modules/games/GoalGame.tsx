/**
 * But dans le tunnel (« Fête dans le tunnel », jeux à deux), repris par Khadije le 04/12/2026 ; règles validées par
 * Khadije le 04/12/2026 (voir goalLogic.ts).
 * Brief (DESIGN §10) : concept, un petit terrain de foot lumineux dans le tunnel, téléphone posé à plat, le but de
 * chaque joueur à son bout de l'écran ; point focal, le ballon de lumière au centre et les deux joueurs qui tournent,
 * flèche pointée ; moment « wow », à chaque but la ligne de but s'allume dans la couleur du buteur et son score grandit,
 * puis à la fin la lumière du gagnant traverse l'écran (comme la Mémoire et la Course).
 * Contrôles : un grand bouton par joueur, touches A (Or) et L (Cyan). Une seule animation continue : le match
 * (requestAnimationFrame), mis en pause si l'onglet est caché. Fin de match : un score par joueur (game "party"),
 * enregistré uniquement via StorageService ; un échec d'enregistrement est affiché, jamais caché.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { Lang } from "../../shared/contracts";
import { Button } from "../../shared/components";
import type { GameServices } from "./sound/soundTypes";
import { ensureGamesMessages } from "./games.messages";
import { pluralKey } from "./quizLogic";
import {
  BALL_R,
  createGoalMatch,
  dash,
  FIELD_H,
  FIELD_W,
  GOAL_CALM,
  GOAL_DEPTH,
  GOAL_NORMAL,
  GOAL_WIDTH,
  goalScoreEntries,
  kickoff,
  PLAYER_R,
  stepGoal,
  timeLeftMs,
  type GoalMatch,
  type GoalPlayer,
} from "./goalLogic";
import "./GoalGame.css";

export interface GoalGameProps {
  services: GameServices;
  /** Retour à l'accueil « Fête dans le tunnel ». */
  onExit(): void;
}

type T = (key: string, vars?: Record<string, string | number>) => string;
type Phase = "intro" | "countdown" | "running" | "goal" | "paused" | "over" | "finished";

const PLAYERS: readonly GoalPlayer[] = [0, 1];
/** Touches présentes en AZERTY comme en QWERTY (les mêmes que la Course). */
const KEY_OF: Record<GoalPlayer, string> = { 0: "A", 1: "L" };
const PLAYER_OF_KEY: Record<string, GoalPlayer> = { a: 0, l: 1 };
/** Départ du match et reprise après une pause. */
const COUNTDOWN_FROM = 3;
/** Coup d'envoi après un but (règle validée : 2 s). */
const KICKOFF_FROM = 2;
/** Temps pendant lequel « But ! » reste affiché avant le retour au centre. */
const GOAL_PAUSE_MS = 1400;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/** Paysage : le terrain est couché (but d'Or à gauche) ; portrait : debout (but d'Or en haut). */
const LANDSCAPE = "(orientation: landscape)";
function subscribeOrientation(onChange: () => void): () => void {
  const mq = window.matchMedia?.(LANDSCAPE);
  mq?.addEventListener("change", onChange);
  return () => mq?.removeEventListener("change", onChange);
}
const isLandscape = () => window.matchMedia?.(LANDSCAPE).matches === true;

/** 95 → « 1:35 ». */
function mmss(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function GoalGame({ services, onExit }: GoalGameProps) {
  const { language, sound, storage } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const landscape = useSyncExternalStore(subscribeOrientation, isLandscape, () => false);
  const t: T = (key, vars) => language.t(`games.${key}`, vars);
  const playerName = (p: GoalPlayer) => t(`party.player.${p}`);

  const [phase, setPhase] = useState<Phase>("intro");
  const [match, setMatch] = useState<GoalMatch>(() => createGoalMatch(GOAL_NORMAL));
  const [count, setCount] = useState(COUNTDOWN_FROM);
  const [announce, setAnnounce] = useState("");
  const [saveError, setSaveError] = useState(false);

  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;
  /** Valeur de départ du compte à rebours en cours (3 au départ et à la reprise, 2 après un but). */
  const countFrom = useRef(COUNTDOWN_FROM);
  const startedAt = useRef(Date.now());
  /** Match dont les scores ont déjà été enregistrés (une seule fois par match). */
  const savedMatch = useRef<GoalMatch | null>(null);
  /** Nombre de buts déjà annoncés (protège contre un double passage de l'effet). */
  const announcedGoals = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const startCountdown = (from: number) => {
    countFrom.current = from;
    setCount(from);
    setPhase("countdown");
  };

  /* ---------- Démarrer ---------- */
  const startMatch = () => {
    startedAt.current = Date.now();
    savedMatch.current = null;
    announcedGoals.current = 0;
    setSaveError(false);
    setMatch(createGoalMatch(prefersReducedMotion() ? GOAL_CALM : GOAL_NORMAL));
    startCountdown(COUNTDOWN_FROM);
  };

  /* ---------- Un appui : le joueur fonce (seulement pendant le jeu) ---------- */
  const onDash = useCallback((player: GoalPlayer) => {
    if (phaseRef.current !== "running") return;
    setMatch((m) => dash(m, player));
  }, []);

  // Clavier : A pour Or, L pour Cyan (sans modificateur, sans répétition, hors champ de saisie).
  useEffect(() => {
    if (phase !== "running") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const player = PLAYER_OF_KEY[e.key.toLowerCase()];
      if (player === undefined) return;
      e.preventDefault();
      onDash(player);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, onDash]);

  /* ---------- Compte à rebours, puis coup d'envoi ---------- */
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count <= 0) {
      setAnnounce(t("goal.announceGo"));
      const go = window.setTimeout(() => setPhase("running"), 500);
      return () => window.clearTimeout(go);
    }
    if (count === countFrom.current) {
      // Au départ et à la reprise, le bouton qui avait le focus a disparu : le focus va au titre du match.
      if (countFrom.current === COUNTDOWN_FROM) headingRef.current?.focus();
      setAnnounce(t("goal.announceCountdown", { n: count }));
    }
    const id = window.setTimeout(() => setCount((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
    // t ne dépend que de language (stable).
  }, [phase, count]);

  /* ---------- Le match : une image après l'autre (seule animation continue de l'écran) ---------- */
  useEffect(() => {
    if (phase !== "running") return;
    let last: number | null = null;
    let id = 0;
    const tick = (now: number) => {
      const dt = last === null ? 0 : now - last;
      last = now;
      setMatch((m) => stepGoal(m, dt));
      id = window.requestAnimationFrame(tick);
    };
    id = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(id);
  }, [phase]);

  // Onglet caché pendant le départ, le jeu ou un but : pause, sans reprise automatique.
  useEffect(() => {
    const onVisibility = () => {
      const p = phaseRef.current;
      if (document.hidden && (p === "running" || p === "countdown" || p === "goal")) setPhase("paused");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const resume = () => {
    if (match.result !== null) {
      setPhase("over");
      return;
    }
    // Pause pendant « But ! » : tout le monde revient au centre avant de reprendre.
    if (match.goalBy !== null) setMatch((m) => kickoff(m));
    startCountdown(COUNTDOWN_FROM);
  };

  /* ---------- Un but, ou le temps écoulé ---------- */
  useEffect(() => {
    if (phase !== "running") return;
    if (match.goalBy !== null && announcedGoals.current < match.goals.length) {
      announcedGoals.current = match.goals.length;
      sound?.play("correct");
      const scored = t("goal.announceGoal", {
        player: playerName(match.goalBy),
        a: playerName(0),
        na: match.score[0],
        b: playerName(1),
        nb: match.score[1],
      });
      setAnnounce(match.result === null ? scored : `${scored} ${endText(match)}`);
      setPhase(match.result === null ? "goal" : "over");
      return;
    }
    if (match.result !== null) {
      if (match.result !== "tie") sound?.play("correct");
      setAnnounce(`${t("goal.announceTimeUp")} ${endText(match)}`);
      setPhase("over");
    }
    // t, playerName et endText ne dépendent que de language (stable).
  }, [phase, match, sound]);

  // « But ! » reste affiché, puis tout le monde revient au centre : coup d'envoi dans 2 s.
  useEffect(() => {
    if (phase !== "goal") return;
    const id = window.setTimeout(() => {
      setMatch((m) => kickoff(m));
      startCountdown(KICKOFF_FROM);
    }, GOAL_PAUSE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "paused" || phase === "over") panelRef.current?.querySelector("button")?.focus();
    if (phase === "intro" || phase === "finished") headingRef.current?.focus();
  }, [phase]);

  // Match terminé : un score par joueur, uniquement via StorageService, une seule fois.
  useEffect(() => {
    if (match.result === null || savedMatch.current === match) return;
    savedMatch.current = match;
    const entries = goalScoreEntries(match, {
      labels: [t("goal.scoreLabel", { player: playerName(0) }), t("goal.scoreLabel", { player: playerName(1) })],
      durationMs: Date.now() - startedAt.current,
      lang,
      createdAt: Date.now(),
      newId: () => crypto.randomUUID(),
    });
    for (const entry of entries) void storage.addScore(entry).catch(() => setSaveError(true));
    // t et playerName ne dépendent que de language (stable) ; la garde savedMatch empêche tout double enregistrement.
  }, [match, lang, storage]);

  function endText(m: GoalMatch): string {
    if (m.result === null) return "";
    if (m.result === "tie") return t("goal.announceEndTie");
    const w = m.result;
    return t("goal.announceEnd", { player: playerName(w), a: m.score[w], b: m.score[w === 0 ? 1 : 0] });
  }

  const live = (
    <p className="ui-visually-hidden" aria-live="polite">
      {announce}
    </p>
  );
  const errorBanner = saveError ? (
    <p className="gm-goal__error" role="alert">
      {t("saveError")}
    </p>
  ) : null;

  /* ---------- Accueil : les règles ---------- */
  if (phase === "intro") {
    return (
      <div className="gm-goal gm-goal--intro">
        <header className="gm-goal__header">
          <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
            {t("goal.back")}
          </Button>
        </header>
        <div className="gm-goal__intro">
          <p className="gm-goal__eyebrow">{t("party.eyebrow")}</p>
          <h1 className="gm-goal__title" ref={headingRef} tabIndex={-1}>
            {t("party.goal.title")}
          </h1>
          <svg className="gm-goal__art" viewBox="0 0 160 64" aria-hidden="true" focusable="false">
            <rect className="gm-goal__art-field" x="12" y="4" width="136" height="56" rx="6" />
            <line className="gm-goal__art-line" x1="80" y1="4" x2="80" y2="60" />
            <rect className="gm-goal__art-net" data-player="0" x="5" y="20" width="7" height="24" />
            <rect className="gm-goal__art-net" data-player="1" x="148" y="20" width="7" height="24" />
            <circle className="gm-goal__art-player" data-player="0" cx="50" cy="30" r="9" />
            <polygon className="gm-goal__art-player" data-player="0" points="61,25 69,30 61,35" />
            <circle className="gm-goal__art-player" data-player="1" cx="114" cy="40" r="9" />
            <polygon className="gm-goal__art-player" data-player="1" points="103,35 95,40 103,45" />
            <circle className="gm-goal__art-ball" cx="82" cy="31" r="5" />
          </svg>
          <h2 className="gm-goal__rules-title">{t("goal.rulesTitle")}</h2>
          <ol className="gm-goal__rules">
            <li>{t("goal.rule1")}</li>
            <li>{t("goal.rule2")}</li>
            <li>{t("goal.rule3")}</li>
          </ol>
          <p className="gm-goal__keys">{t("goal.keys")}</p>
          <Button onClick={startMatch}>{t("goal.start")}</Button>
        </div>
        {live}
      </div>
    );
  }

  /* ---------- Fin du match ---------- */
  const winner = match.result;
  if (phase === "finished") {
    return (
      <div className="gm-goal gm-goal--result" data-winner={winner ?? "tie"}>
        {(winner === 0 || winner === 1) && <span className="gm-goal__sweep" data-player={winner} aria-hidden="true" />}
        {errorBanner}
        <div className="gm-goal__result">
          <div className="gm-goal__result-head">
            <p className="gm-goal__eyebrow">{t("goal.resultEyebrow")}</p>
            <h1 className="gm-goal__title" ref={headingRef} tabIndex={-1}>
              {winner === 0 || winner === 1 ? t("goal.winner", { player: playerName(winner) }) : t("goal.tie")}
            </h1>
          </div>
          <p className="gm-goal__final">
            {PLAYERS.map((p) => (
              <span key={p} className="gm-goal__final-side" data-player={p} data-won={winner === p ? "true" : undefined}>
                <span className="gm-goal__final-name">{playerName(p)}</span>
                <span className="gm-goal__final-value" aria-hidden="true">
                  {match.score[p]}
                </span>
                <span className="ui-visually-hidden">
                  {t(`goal.goals.${pluralKey(lang, match.score[p])}`, { n: match.score[p] })}
                </span>
              </span>
            ))}
          </p>
          <div className="gm-goal__actions">
            <Button variant="secondary" onClick={startMatch}>
              {t("goal.replay")}
            </Button>
            <Button onClick={onExit} icon="arrow-left" iconPosition="start">
              {t("goal.back")}
            </Button>
          </div>
          <section className="gm-goal__recap" aria-labelledby="gm-goal-recap-title">
            <h2 className="gm-goal__recap-title" id="gm-goal-recap-title">
              {t("goal.recapTitle")}
            </h2>
            {match.goals.length === 0 ? (
              <p className="gm-goal__recap-none">{t("goal.recapNone")}</p>
            ) : (
              <ol className="gm-goal__recap-list">
                {match.goals.map((g, i) => (
                  <li key={i} className="gm-goal__recap-item" data-player={g.by}>
                    {t("goal.recapItem", { time: mmss(Math.floor(g.atMs / 1000)), player: playerName(g.by) })}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        {live}
      </div>
    );
  }

  /* ---------- Le match : côté Or, terrain, côté Cyan ---------- */
  const clock = mmss(Math.ceil(timeLeftMs(match) / 1000));
  return (
    <div className="gm-goal gm-goal--play" data-phase={phase}>
      <header className="gm-goal__header">
        <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
          {t("goal.back")}
        </Button>
        <h1 className="gm-goal__heading" ref={headingRef} tabIndex={-1}>
          {t("party.goal.title")}
        </h1>
        <p className="gm-goal__clock">
          <span className="ui-visually-hidden">{t("goal.clockLabel")} </span>
          {clock}
        </p>
      </header>
      {errorBanner}

      <div className="gm-goal__table">
        {PLAYERS.map((p) => (
          <Side key={p} player={p} goals={match.score[p]} lang={lang} t={t} onDash={onDash} />
        ))}

        <div className="gm-goal__pitch">
          <Pitch match={match} landscape={landscape} flash={phase === "goal" || phase === "over" ? match.goalBy : null} />
          <div className="gm-goal__overlay">
            {phase === "countdown" && (
              <p className="gm-goal__count" key={count} aria-hidden="true">
                {count > 0 ? count : t("goal.go")}
              </p>
            )}
            {phase === "goal" && match.goalBy !== null && (
              <p className="gm-goal__banner" data-player={match.goalBy} aria-hidden="true">
                <span className="gm-goal__banner-title">{t("goal.goal")}</span>
                <span className="gm-goal__banner-text">{t("goal.scored", { player: playerName(match.goalBy) })}</span>
              </p>
            )}
            {phase === "paused" && (
              <div className="gm-goal__panel" ref={panelRef}>
                <p className="gm-goal__panel-title">{t("goal.paused")}</p>
                <p className="gm-goal__panel-text">{t("goal.pausedText")}</p>
                <Button onClick={resume}>{t("goal.resume")}</Button>
              </div>
            )}
            {phase === "over" && (
              <div
                className="gm-goal__panel"
                ref={panelRef}
                data-player={winner === 0 || winner === 1 ? winner : undefined}
              >
                <p className="gm-goal__panel-title">{match.goalBy !== null ? t("goal.goal") : t("goal.timeUp")}</p>
                <p className="gm-goal__panel-text">
                  {winner === 0 || winner === 1 ? t("goal.winner", { player: playerName(winner) }) : t("goal.tie")}
                </p>
                <Button onClick={() => setPhase("finished")}>{t("goal.seeResult")}</Button>
              </div>
            )}
          </div>
        </div>
      </div>
      {live}
    </div>
  );
}

interface SideProps {
  player: GoalPlayer;
  goals: number;
  lang: Lang;
  t: T;
  onDash(player: GoalPlayer): void;
}

/** Le côté d'un joueur (à son bout de l'écran, à l'endroit pour lui) : son nom, ses buts et son grand bouton. */
function Side({ player, goals, lang, t, onDash }: SideProps) {
  const name = t(`party.player.${player}`);
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    onDash(player);
  };
  // Entrée ou Espace au clavier (detail 0) ; un toucher ou un clic est déjà compté par onPointerDown.
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) onDash(player);
  };
  return (
    <section className="gm-goal__side" data-player={player} aria-label={t("goal.side", { player: name })}>
      <div className="gm-goal__side-inner">
        <p className="gm-goal__who">
          <span className="gm-goal__name">{name}</span>
          {/* La clé change à chaque but : le chiffre grandit une fois (moment « wow »). */}
          <span
            className="gm-goal__goals"
            key={`goals-${goals}`}
            data-scored={goals > 0 ? "true" : undefined}
            aria-hidden="true"
          >
            {goals}
          </span>
          <span className="ui-visually-hidden">{t(`goal.goals.${pluralKey(lang, goals)}`, { n: goals })}</span>
        </p>
        <button
          type="button"
          className="gm-goal__dash"
          aria-label={t("goal.dashLabel", { player: name, key: KEY_OF[player] })}
          onPointerDown={onPointerDown}
          onClick={onClick}
        >
          <span>{t("goal.dash")}</span>
          <kbd className="gm-goal__dash-key">{KEY_OF[player]}</kbd>
        </button>
      </div>
    </section>
  );
}

/**
 * Le terrain vu de dessus (unités de goalLogic). En portrait, le but d'Or est en haut ; en paysage, le terrain est
 * couché et le but d'Or est à gauche. Seuls les attributs transform des joueurs et du ballon changent à chaque image.
 * Les traits gardent la même épaisseur à l'écran quelle que soit la taille du terrain (non-scaling-stroke).
 */
function Pitch({ match, landscape, flash }: { match: GoalMatch; landscape: boolean; flash: GoalPlayer | null }) {
  const m = 0.2;
  const viewBox = landscape
    ? `${-GOAL_DEPTH} ${-m} ${FIELD_H + 2 * GOAL_DEPTH} ${FIELD_W + 2 * m}`
    : `${-m} ${-GOAL_DEPTH} ${FIELD_W + 2 * m} ${FIELD_H + 2 * GOAL_DEPTH}`;
  // Paysage : (x, y) → (y, FIELD_W − x).
  const turn = landscape ? `translate(0 ${FIELD_W}) rotate(-90)` : undefined;
  const mouthX = (FIELD_W - GOAL_WIDTH) / 2;
  const fixed = "non-scaling-stroke";
  const { ball } = match;
  return (
    <svg className="gm-goal__svg" viewBox={viewBox} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="gm-goal-glow">
          <stop className="gm-goal__glow-in" offset="0%" />
          <stop className="gm-goal__glow-out" offset="100%" />
        </radialGradient>
      </defs>
      <g transform={turn}>
        <rect className="gm-goal__field" x={0} y={0} width={FIELD_W} height={FIELD_H} rx={0.3} vectorEffect={fixed} />
        <line className="gm-goal__mark" x1={0} y1={FIELD_H / 2} x2={FIELD_W} y2={FIELD_H / 2} vectorEffect={fixed} />
        <circle className="gm-goal__mark" cx={FIELD_W / 2} cy={FIELD_H / 2} r={1.1} vectorEffect={fixed} />
        {/* Les buts : celui d'Or en haut, celui de Cyan en bas. Le but où le ballon entre s'allume aux couleurs du buteur. */}
        <g className="gm-goal__net" data-player="0" data-flash={flash === 1 ? "1" : undefined}>
          <rect x={mouthX} y={-GOAL_DEPTH} width={GOAL_WIDTH} height={GOAL_DEPTH} vectorEffect={fixed} />
          <line className="gm-goal__goal-line" x1={mouthX} y1={0} x2={mouthX + GOAL_WIDTH} y2={0} vectorEffect={fixed} />
        </g>
        <g className="gm-goal__net" data-player="1" data-flash={flash === 0 ? "0" : undefined}>
          <rect x={mouthX} y={FIELD_H} width={GOAL_WIDTH} height={GOAL_DEPTH} vectorEffect={fixed} />
          <line
            className="gm-goal__goal-line"
            x1={mouthX}
            y1={FIELD_H}
            x2={mouthX + GOAL_WIDTH}
            y2={FIELD_H}
            vectorEffect={fixed}
          />
        </g>

        {PLAYERS.map((p) => {
          const s = match.strikers[p];
          return (
            <g
              key={p}
              className="gm-goal__player"
              data-player={p}
              data-dashing={s.dashLeftMs > 0 ? "true" : undefined}
              transform={`translate(${s.x.toFixed(3)} ${s.y.toFixed(3)}) rotate(${((s.angle * 180) / Math.PI).toFixed(1)})`}
            >
              <circle className="gm-goal__player-halo" r={PLAYER_R * 1.45} />
              <circle className="gm-goal__player-body" r={PLAYER_R} />
              <line className="gm-goal__player-eye" x1={0} y1={0} x2={PLAYER_R * 0.7} y2={0} />
              <polygon
                className="gm-goal__player-arrow"
                points={`${PLAYER_R + 0.08},-0.2 ${PLAYER_R + 0.42},0 ${PLAYER_R + 0.08},0.2`}
              />
            </g>
          );
        })}

        <g className="gm-goal__ball" transform={`translate(${ball.x.toFixed(3)} ${ball.y.toFixed(3)})`}>
          <circle r={BALL_R * 2.6} fill="url(#gm-goal-glow)" />
          <circle className="gm-goal__ball-core" r={BALL_R} />
        </g>
      </g>
    </svg>
  );
}
