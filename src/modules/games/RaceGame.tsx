/**
 * Course sous la Manche (« Fête dans le tunnel », jeux à deux) — brief validé par Meymate (DESIGN §10) :
 * concept : le tunnel sous la Manche devient deux couloirs de lumière, un par joueur, téléphone posé à plat entre eux ;
 * point focal : la capsule de lumière de chaque joueur dans son couloir, avec son grand bouton à son bout de l'écran ;
 * moment « wow » : à la fin de la course, la lumière de l'équipe gagnante traverse l'écran et son score s'allume.
 * Règles (raceLogic.ts, fonctions pures testées) : un appui fait passer la capsule du sol au plafond (ou l'inverse)
 * pour éviter les trous ; la vitesse augmente ; le dernier encore en course gagne la manche ; deux manches gagnées
 * remportent la course. Contrôles : un grand bouton par joueur, touches A (Or) et L (Cyan).
 * Une seule animation continue : la course (requestAnimationFrame), mise en pause si l'onglet est caché.
 * Fin de course : un score par joueur (game "party"), enregistré uniquement via StorageService ;
 * un échec d'enregistrement est affiché, jamais caché.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { Lang } from "../../shared/contracts";
import { Button } from "../../shared/components";
import type { GameServices } from "./sound/soundTypes";
import { ensureGamesMessages } from "./games.messages";
import { pluralKey } from "./quizLogic";
import {
  addRound,
  capsuleLift,
  createCourse,
  createMatch,
  createRound,
  flipRunner,
  matchWinner,
  RACE_CALM,
  RACE_NORMAL,
  raceScoreEntries,
  raceWins,
  solidSegments,
  stepRound,
  VIEW_BEHIND_M,
  VIEW_M,
  type RaceMatch,
  type RacePlayer,
  type RaceRound,
  type Runner,
} from "./raceLogic";
import "./RaceGame.css";

export interface RaceGameProps {
  services: GameServices;
  /** Retour à l'accueil « Fête dans le tunnel ». */
  onExit(): void;
}

type T = (key: string, vars?: Record<string, string | number>) => string;
type Phase = "intro" | "countdown" | "running" | "paused" | "roundOver" | "finished";

const PLAYERS: readonly RacePlayer[] = [0, 1];
/** Touches présentes en AZERTY comme en QWERTY. */
const KEY_OF: Record<RacePlayer, string> = { 0: "A", 1: "L" };
const PLAYER_OF_KEY: Record<string, RacePlayer> = { a: 0, l: 1 };
const COUNTDOWN_FROM = 3;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

export function RaceGame({ services, onExit }: RaceGameProps) {
  const { language, sound, storage } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t: T = (key, vars) => language.t(`games.${key}`, vars);
  const playerName = (p: RacePlayer) => t(`party.player.${p}`);

  const [phase, setPhase] = useState<Phase>("intro");
  const [match, setMatch] = useState<RaceMatch>(createMatch);
  const [round, setRound] = useState<RaceRound | null>(null);
  const [count, setCount] = useState(COUNTDOWN_FROM);
  const [announce, setAnnounce] = useState("");
  const [saveError, setSaveError] = useState(false);

  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;
  const startedAt = useRef(Date.now());
  /** Course dont les scores ont déjà été enregistrés (une seule fois par course). */
  const savedMatch = useRef<RaceMatch | null>(null);
  /** Manche déjà comptée (protège contre un double passage de l'effet). */
  const countedRound = useRef<RaceRound | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const roundHeadingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<HTMLDivElement>(null);

  const roundNumber = match.rounds.length + (phase === "roundOver" || phase === "finished" ? 0 : 1);
  const winner = matchWinner(match);
  const wins = raceWins(match);

  /* ---------- Démarrer une manche ---------- */
  const startRound = useCallback(() => {
    const tuning = prefersReducedMotion() ? RACE_CALM : RACE_NORMAL;
    setRound(createRound(createCourse(tuning), tuning));
    setCount(COUNTDOWN_FROM);
    setPhase("countdown");
  }, []);

  const startMatch = () => {
    startedAt.current = Date.now();
    savedMatch.current = null;
    countedRound.current = null;
    setSaveError(false);
    setMatch(createMatch());
    startRound();
  };

  /* ---------- Un appui : la capsule change de paroi (seulement pendant la course) ---------- */
  const flip = useCallback((player: RacePlayer) => {
    if (phaseRef.current !== "running") return;
    setRound((r) => (r === null ? r : flipRunner(r, player)));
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
      flip(player);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, flip]);

  /* ---------- Compte à rebours : 3, 2, 1, puis la course ---------- */
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === COUNTDOWN_FROM) roundHeadingRef.current?.focus();
    if (count <= 0) {
      // « Partez ! » reste affiché une demi-seconde, puis la course part.
      setAnnounce(t("race.announceGo", { n: roundNumber }));
      const go = window.setTimeout(() => setPhase("running"), 500);
      return () => window.clearTimeout(go);
    }
    if (count === COUNTDOWN_FROM) setAnnounce(t("race.announceCountdown", { n: roundNumber }));
    const id = window.setTimeout(() => setCount((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
    // t ne dépend que de language (stable) ; roundNumber suit match, déjà fixé pendant le compte à rebours.
  }, [phase, count]);

  /* ---------- La course : une image après l'autre (seule animation continue de l'écran) ---------- */
  useEffect(() => {
    if (phase !== "running") return;
    let last: number | null = null;
    let id = 0;
    const tick = (now: number) => {
      const dt = last === null ? 0 : now - last;
      last = now;
      setRound((r) => (r === null || r.result !== null ? r : stepRound(r, dt)));
      id = window.requestAnimationFrame(tick);
    };
    id = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(id);
  }, [phase]);

  // Onglet caché pendant le départ ou la course : pause, sans reprise automatique.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && (phaseRef.current === "running" || phaseRef.current === "countdown")) setPhase("paused");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (phase === "paused") resumeRef.current?.querySelector("button")?.focus();
    if (phase === "roundOver") nextRef.current?.querySelector("button")?.focus();
    if (phase === "intro" || phase === "finished") headingRef.current?.focus();
  }, [phase]);

  /* ---------- Chutes (son et annonce), puis fin de manche ---------- */
  const previous = useRef<RaceRound | null>(round);
  useEffect(() => {
    const before = previous.current;
    previous.current = round;
    if (!round || !before || before.course !== round.course) return;
    const fallen = PLAYERS.filter((p) => before.runners[p].fellAt === null && round.runners[p].fellAt !== null);
    if (fallen.length > 0) sound?.play("wrong");
    if (fallen.length > 0 && round.result === null) {
      const p = fallen[0]!;
      setAnnounce(t("race.announceFall", { player: playerName(p), m: Math.round(round.runners[p].fellAt ?? 0) }));
    }
    // t et playerName ne dépendent que de language (stable).
  }, [round, sound]);

  useEffect(() => {
    if (phase !== "running" || !round || round.result === null || countedRound.current === round) return;
    countedRound.current = round;
    const next = addRound(match, round);
    setMatch(next);
    setPhase("roundOver");
    const n = next.rounds.length;
    const r = round.result;
    const roundText =
      r === "tie" ? t("race.announceRoundTie", { n }) : t("race.announceRoundWin", { player: playerName(r), n });
    const done = matchWinner(next);
    if (done === null) setAnnounce(roundText);
    else {
      // Score du gagnant en premier : « Cyan remporte la course, 2 à 0 ».
      const won = raceWins(next);
      const end =
        done === "tie"
          ? t("race.announceEndTie")
          : t("race.announceEnd", { player: playerName(done), a: won[done], b: won[done === 0 ? 1 : 0] });
      setAnnounce(`${roundText} ${end}`);
      if (done !== "tie") sound?.play("correct");
    }
    // t et playerName ne dépendent que de language (stable).
  }, [phase, round, match, sound]);

  // Course terminée : un score par joueur, uniquement via StorageService, une seule fois.
  useEffect(() => {
    if (matchWinner(match) === null || savedMatch.current === match) return;
    savedMatch.current = match;
    const entries = raceScoreEntries(match, {
      labels: [t("race.scoreLabel", { player: playerName(0) }), t("race.scoreLabel", { player: playerName(1) })],
      durationMs: Date.now() - startedAt.current,
      lang,
      createdAt: Date.now(),
      newId: () => crypto.randomUUID(),
    });
    for (const entry of entries) void storage.addScore(entry).catch(() => setSaveError(true));
    // t et playerName ne dépendent que de language (stable) ; la garde savedMatch empêche tout double enregistrement.
  }, [match, lang, storage]);

  const live = (
    <p className="ui-visually-hidden" aria-live="polite">
      {announce}
    </p>
  );
  const errorBanner = saveError ? (
    <p className="gm-race__error" role="alert">
      {t("saveError")}
    </p>
  ) : null;

  /* ---------- Accueil : les règles ---------- */
  if (phase === "intro") {
    return (
      <div className="gm-race gm-race--intro">
        <header className="gm-race__header">
          <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
            {t("race.back")}
          </Button>
        </header>
        <div className="gm-race__intro">
          <p className="gm-race__eyebrow">{t("party.eyebrow")}</p>
          <h1 className="gm-race__title" ref={headingRef} tabIndex={-1}>
            {t("party.race.title")}
          </h1>
          <div className="gm-race__art" aria-hidden="true">
            {PLAYERS.map((p) => (
              <span key={p} className="gm-race__art-lane" data-player={p}>
                <span className="gm-race__art-capsule" />
              </span>
            ))}
          </div>
          <h2 className="gm-race__rules-title">{t("race.rulesTitle")}</h2>
          <ol className="gm-race__rules">
            <li>{t("race.rule1")}</li>
            <li>{t("race.rule2")}</li>
            <li>{t("race.rule3")}</li>
          </ol>
          <p className="gm-race__keys">{t("race.keys")}</p>
          <Button onClick={startMatch}>{t("race.start")}</Button>
        </div>
        {live}
      </div>
    );
  }

  /* ---------- Fin de la course ---------- */
  if (phase === "finished") {
    return (
      <div className="gm-race gm-race--result" data-winner={winner ?? "tie"}>
        {(winner === 0 || winner === 1) && <span className="gm-race__sweep" data-player={winner} aria-hidden="true" />}
        {errorBanner}
        <div className="gm-race__result">
          <div className="gm-race__result-head">
            <p className="gm-race__eyebrow">{t("race.resultEyebrow")}</p>
            <h1 className="gm-race__title" ref={headingRef} tabIndex={-1}>
              {winner === 0 || winner === 1 ? t("race.winner", { player: playerName(winner) }) : t("race.tie")}
            </h1>
          </div>
          <p className="gm-race__final">
            {PLAYERS.map((p) => (
              <span key={p} className="gm-race__final-side" data-player={p} data-won={winner === p ? "true" : undefined}>
                <span className="gm-race__final-name">{playerName(p)}</span>
                <span className="gm-race__final-value" aria-hidden="true">
                  {wins[p]}
                </span>
                <span className="ui-visually-hidden">{t(`race.wins.${pluralKey(lang, wins[p])}`, { n: wins[p] })}</span>
              </span>
            ))}
          </p>
          <div className="gm-race__actions">
            <Button variant="secondary" onClick={startMatch}>
              {t("race.replay")}
            </Button>
            <Button onClick={onExit} icon="arrow-left" iconPosition="start">
              {t("race.back")}
            </Button>
          </div>
          <section className="gm-race__recap" aria-labelledby="gm-race-recap-title">
            <h2 className="gm-race__recap-title" id="gm-race-recap-title">
              {t("race.recapTitle")}
            </h2>
            <ol className="gm-race__recap-list">
              {match.rounds.map((r, i) => (
                <li
                  key={i}
                  className="gm-race__recap-item"
                  data-player={r.result === "tie" ? undefined : r.result}
                >
                  {r.result === "tie"
                    ? t("race.recapTie", { n: i + 1, m: r.distance })
                    : t("race.recapWin", { n: i + 1, player: playerName(r.result), m: r.distance })}
                </li>
              ))}
            </ol>
          </section>
        </div>
        {live}
      </div>
    );
  }

  /* ---------- La course : couloir Or, centre, couloir Cyan ---------- */
  const distance = round?.distance ?? 0;
  const last = match.rounds[match.rounds.length - 1];
  return (
    <div className="gm-race gm-race--play" data-phase={phase}>
      <header className="gm-race__header">
        <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
          {t("race.back")}
        </Button>
        <h1 className="gm-race__heading">{t("party.race.title")}</h1>
      </header>
      {errorBanner}

      <div className="gm-race__table">
        {round &&
          PLAYERS.map((p) => (
            <Lane
              key={p}
              player={p}
              round={round}
              wins={wins[p]}
              lang={lang}
              t={t}
              onFlip={flip}
            />
          ))}

        <div className="gm-race__center">
          <h2 className="gm-race__round" ref={roundHeadingRef} tabIndex={-1}>
            {t("race.round", { n: Math.max(1, roundNumber) })}
          </h2>
          <p className="gm-race__score" aria-hidden="true">
            <span data-player="0">{wins[0]}</span>
            <span className="gm-race__score-sep">–</span>
            <span data-player="1">{wins[1]}</span>
          </p>
          <p className="ui-visually-hidden">
            {t("race.scoreSr", { a: playerName(0), na: wins[0], b: playerName(1), nb: wins[1] })}
          </p>

          {phase === "countdown" && (
            <p className="gm-race__count" key={count} aria-hidden="true">
              {count > 0 ? count : t("race.go")}
            </p>
          )}
          {phase === "running" && <p className="gm-race__distance">{t("race.distance", { m: Math.floor(distance) })}</p>}
          {phase === "paused" && (
            <div className="gm-race__panel" ref={resumeRef}>
              <p className="gm-race__panel-title">{t("race.paused")}</p>
              <p className="gm-race__panel-text">{t("race.pausedText")}</p>
              <Button
                onClick={() => {
                  setCount(COUNTDOWN_FROM);
                  setPhase("countdown");
                }}
              >
                {t("race.resume")}
              </Button>
            </div>
          )}
          {phase === "roundOver" && last && (
            <div className="gm-race__panel" ref={nextRef} data-player={last.result === "tie" ? undefined : last.result}>
              <p className="gm-race__panel-title">
                {last.result === "tie" ? t("race.roundTie") : t("race.roundWin", { player: playerName(last.result) })}
              </p>
              <p className="gm-race__panel-text">{t("race.roundAt", { m: last.distance })}</p>
              {winner === null ? (
                <Button onClick={startRound}>{t("race.next")}</Button>
              ) : (
                <Button onClick={() => setPhase("finished")}>{t("race.seeResult")}</Button>
              )}
            </div>
          )}
        </div>
      </div>
      {live}
    </div>
  );
}

interface LaneProps {
  player: RacePlayer;
  round: RaceRound;
  wins: number;
  lang: Lang;
  t: T;
  onFlip(player: RacePlayer): void;
}

/**
 * Le côté d'un joueur (à son bout de l'écran, à l'endroit pour lui) : son nom et ses manches gagnées, son couloir
 * de lumière (parois pleines, trous, capsule), puis son grand bouton.
 */
function Lane({ player, round, wins, lang, t, onFlip }: LaneProps) {
  const runner: Runner = round.runners[player];
  const name = t(`party.player.${player}`);
  const from = round.distance - VIEW_BEHIND_M;
  const to = from + VIEW_M;
  const ceiling = solidSegments(round.course, "ceiling", from - 1, to + 1);
  const floor = solidSegments(round.course, "floor", from - 1, to + 1);
  const ticks: number[] = [];
  for (let m = Math.ceil(from / 2) * 2; m <= to; m += 2) ticks.push(m);
  const fell = runner.fellAt !== null;
  const lift = fell ? (runner.surface === "ceiling" ? 1 : 0) : capsuleLift(runner, round.tuning);

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    onFlip(player);
  };
  // Entrée ou Espace au clavier (detail 0) ; un toucher ou un clic est déjà compté par onPointerDown.
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) onFlip(player);
  };

  return (
    <section
      className="gm-race__side"
      data-player={player}
      data-fell={fell ? "true" : undefined}
      aria-label={t("race.lane", { player: name })}
    >
      <div className="gm-race__side-inner">
        <p className="gm-race__who">
          <span className="gm-race__name">{name}</span>
          <span className="gm-race__wins" aria-hidden="true">
            {wins}
          </span>
          <span className="ui-visually-hidden">{t(`race.wins.${pluralKey(lang, wins)}`, { n: wins })}</span>
        </p>

        <div className="gm-race__lane" aria-hidden="true">
          <svg className="gm-race__walls" viewBox={`0 0 ${VIEW_M} 10`} preserveAspectRatio="none" focusable="false">
            <g transform={`translate(${-from} 0)`}>
              {ticks.map((m) => (
                <rect key={m} className="gm-race__tick" x={m} y={4.85} width={0.06} height={0.3} />
              ))}
              {ceiling.map(([a, b]) => (
                <rect key={`c${a}`} className="gm-race__wall" x={a} y={0} width={b - a} height={1.2} />
              ))}
              {floor.map(([a, b]) => (
                <rect key={`f${a}`} className="gm-race__wall" x={a} y={8.8} width={b - a} height={1.2} />
              ))}
            </g>
          </svg>
          <span
            className="gm-race__capsule"
            data-surface={runner.surface}
            data-flying={runner.flightLeftMs > 0 ? "true" : undefined}
            data-fell={fell ? "true" : undefined}
            style={{ "--lift": lift.toFixed(3), left: `${(VIEW_BEHIND_M / VIEW_M) * 100}%` } as CSSProperties}
          />
          {fell && <span className="gm-race__fell">{t("race.fell", { m: Math.round(runner.fellAt ?? 0) })}</span>}
        </div>

        <button
          type="button"
          className="gm-race__flip"
          aria-label={t("race.flipLabel", { player: name, key: KEY_OF[player] })}
          onPointerDown={onPointerDown}
          onClick={onClick}
        >
          <span className="gm-race__flip-text">{t("race.flip")}</span>
          <kbd className="gm-race__flip-key">{KEY_OF[player]}</kbd>
        </button>
      </div>
    </section>
  );
}
