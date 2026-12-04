/**
 * Duel face à face (ME-6) — brief validé par Meymate :
 * concept : « le tunnel a deux entrées », un téléphone à plat, une moitié d'écran par joueur (Or en haut, Cyan en bas) ;
 * point focal : la question répétée dans chaque moitié, deux grands boutons sous le pouce, score au centre ;
 * moment « wow » : une traînée de lumière part du bouton gagnant vers le score, la moitié gagnante s'illumine.
 * Décisions : moitié du haut tournée de 180° sur téléphone, côte à côte sur ordinateur ; clavier D/F (Or), J/K (Cyan) ;
 * 15 s maximum par manche ; sauvegarde à la fin seulement (un addScore par joueur) ; la langue change à la manche suivante.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Lang } from "../../shared/contracts";
import type { GameServices } from "./sound/soundTypes";
import { Button } from "../../shared/components";
import { ensureGamesMessages } from "./games.messages";
import {
  createDuel,
  createDuelDeck,
  currentQuestion,
  duelWinner,
  expireRound,
  isLocked,
  lastResult,
  nextRound,
  ROUND_LIMIT_MS,
  roundMsLeft,
  tap,
  WRONG_LOCK_MS,
  type DuelPlayer,
  type DuelQuestion,
  type DuelState,
} from "./duelLogic";
import "./FaceOffDuel.css";

export interface FaceOffDuelProps {
  services: GameServices;
  onExit(): void;
}

type T = (key: string, vars?: Record<string, string | number>) => string;

const TICK_MS = 100;
const PLAYERS: readonly DuelPlayer[] = [0, 1];
/** Touches identiques en AZERTY et en QWERTY. */
const KEYS: Record<string, [DuelPlayer, 0 | 1]> = { d: [0, 0], f: [0, 1], j: [1, 0], k: [1, 1] };

export function FaceOffDuel({ services, onExit }: FaceOffDuelProps) {
  const { storage, language, sound } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t: T = (key, vars) => language.t(`games.${key}`, vars);

  const [duel, setDuel] = useState<DuelState | null>(null);
  const [now, setNow] = useState(0);
  const [roundLang, setRoundLang] = useState<Lang>(lang);
  const [saveError, setSaveError] = useState(false);
  const startedAt = useRef(0);
  const saved = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Le Button partagé ne transmet pas de ref : on retrouve le bouton « Manche suivante » dans son conteneur.
  const nextRef = useRef<HTMLDivElement>(null);

  const phase = duel?.phase ?? "intro";

  useEffect(() => {
    if (phase === "intro" || phase === "finished") headingRef.current?.focus();
    if (phase === "revealed") nextRef.current?.querySelector("button")?.focus();
  }, [phase, duel?.round]);

  // Sons (ME-8) : une manche gagnée = bonne réponse ; un choix faux = mauvaise réponse.
  const heard = useRef({ results: 0, wrong: 0 });
  useEffect(() => {
    if (!duel) return;
    const results = duel.results.length;
    const wrong = duel.wrong[0].length + duel.wrong[1].length;
    if (results > heard.current.results && duel.results[results - 1] !== "none") sound?.play("correct");
    else if (wrong > heard.current.wrong) sound?.play("wrong");
    heard.current = { results, wrong };
  }, [duel, sound]);

  // Horloge de la manche (seulement pendant le jeu).
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  // Fin de manche sans bonne réponse.
  useEffect(() => {
    if (duel?.phase === "playing") {
      const expired = expireRound(duel, now);
      if (expired !== duel) setDuel(expired);
    }
  }, [duel, now]);

  const start = () => {
    const time = Date.now();
    saved.current = false;
    startedAt.current = time;
    setSaveError(false);
    setRoundLang(lang);
    setNow(time);
    setDuel(createDuel(createDuelDeck(), time));
  };

  const play = useCallback((player: DuelPlayer, choice: 0 | 1) => {
    const time = Date.now();
    setNow(time);
    setDuel((d) => (d ? tap(d, player, choice, time) : d));
  }, []);

  /** Sauvegarde de fin de duel, uniquement via StorageService ; un échec est signalé, jamais caché. */
  const saveResult = (final: DuelState) => {
    if (saved.current) return;
    saved.current = true;
    const durationMs = Date.now() - startedAt.current;
    for (const player of PLAYERS) {
      void storage
        .addScore({
          id: crypto.randomUUID(),
          game: "duel",
          label: t(`duel.player.${player}`),
          score: final.scores[player],
          correct: final.scores[player],
          total: final.deck.length,
          durationMs,
          lang,
          createdAt: Date.now(),
        })
        .catch(() => setSaveError(true));
    }
  };

  const next = () => {
    if (!duel) return;
    const time = Date.now();
    const after = nextRound(duel, time);
    if (after.phase === "finished") saveResult(after);
    setRoundLang(lang);
    setNow(time);
    setDuel(after);
  };

  // Clavier : D/F pour Or, J/K pour Cyan (sans modificateur, hors champ de saisie).
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const hit = KEYS[e.key.toLowerCase()];
      if (!hit) return;
      e.preventDefault();
      play(hit[0], hit[1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, play]);

  const errorBanner = saveError ? (
    <p className="gm-duel__error" role="alert">
      {t("saveError")}
    </p>
  ) : null;

  /* ---------- Accueil ---------- */
  if (!duel) {
    return (
      <div className="gm-duel gm-duel--intro">
        <header className="gm-duel__header">
          <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
            {t("duel.exit")}
          </Button>
        </header>
        <div className="gm-duel__intro">
          <p className="gm-duel__eyebrow">{t("duel.eyebrow")}</p>
          <h1 className="gm-duel__title" ref={headingRef} tabIndex={-1}>
            {t("duel.title")}
          </h1>
          <p className="gm-duel__lead">{t("duel.lead")}</p>
          <div className="gm-duel__entrances" aria-hidden="true">
            <span className="gm-duel__entrance" data-player="0" />
            <span className="gm-duel__entrance" data-player="1" />
          </div>
          <div>
            <Button onClick={start} icon="arrow-right">
              {t("duel.start")}
            </Button>
          </div>
          <ul className="gm-duel__rules">
            <li>{t("duel.rule1")}</li>
            <li>{t("duel.rule2")}</li>
            <li>{t("duel.rule3")}</li>
            <li className="gm-duel__keys-hint">{t("duel.keys")}</li>
          </ul>
        </div>
      </div>
    );
  }

  /* ---------- Résultat ---------- */
  if (duel.phase === "finished") {
    const w = duelWinner(duel);
    return (
      <div className="gm-duel gm-duel--result">
        {errorBanner}
        <div className="gm-duel__result" data-winner={w ?? "tie"}>
          <p className="gm-duel__eyebrow">{t("duel.resultEyebrow")}</p>
          <h1 className="gm-duel__title" ref={headingRef} tabIndex={-1}>
            {w === "tie" || w === null ? t("duel.tie") : t("duel.winner", { player: t(`duel.player.${w}`) })}
          </h1>
          <p className="gm-duel__final-score">
            {PLAYERS.map((p) => (
              <span key={p} className="gm-duel__final-side" data-player={p} data-won={w === p ? "true" : undefined}>
                <span className="gm-duel__final-name">{t(`duel.player.${p}`)}</span>
                <span className="gm-duel__final-value">{duel.scores[p]}</span>
              </span>
            ))}
          </p>
          <ol className="gm-duel__history" aria-hidden="true">
            {duel.results.map((r, i) => (
              <li key={i} data-player={r === "none" ? undefined : r} />
            ))}
          </ol>
          <div className="gm-duel__actions">
            <Button variant="secondary" onClick={start}>
              {t("duel.rematch")}
            </Button>
            <Button onClick={onExit}>{t("duel.exit")}</Button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Arène : deux moitiés et la bande centrale ---------- */
  const q = currentQuestion(duel);
  if (!q) return null;
  const result = duel.phase === "revealed" ? lastResult(duel) : null;
  const left = duel.phase === "playing" ? roundMsLeft(duel, now) : 0;
  const announce =
    result === null
      ? ""
      : result === "none"
        ? t("duel.nobody")
        : `${t("duel.roundWon", { player: t(`duel.player.${result}`) })} ${t("duel.score", { a: duel.scores[0], b: duel.scores[1] })}`;

  return (
    <div className="gm-duel gm-duel--arena" data-phase={duel.phase}>
      {errorBanner}
      <div className="gm-duel__arena">
        {PLAYERS.map((player) => (
          <Half
            key={player}
            player={player}
            question={q}
            duel={duel}
            now={now}
            lang={roundLang}
            t={t}
            onTap={play}
          />
        ))}

        <div className="gm-duel__center">
          <p className="gm-duel__round">{t("duel.round", { n: duel.round + 1, total: duel.deck.length })}</p>
          <p className="gm-duel__score" aria-label={t("duel.score", { a: duel.scores[0], b: duel.scores[1] })}>
            <span data-player="0" key={`a${duel.scores[0]}`}>
              {duel.scores[0]}
            </span>
            <span className="gm-duel__dash" aria-hidden="true">
              –
            </span>
            <span data-player="1" key={`b${duel.scores[1]}`}>
              {duel.scores[1]}
            </span>
          </p>
          <div
            className="gm-duel__timer"
            role="progressbar"
            aria-label={t("duel.timeLeft")}
            aria-valuemin={0}
            aria-valuemax={ROUND_LIMIT_MS / 1000}
            aria-valuenow={Math.ceil(left / 1000)}
          >
            <span className="gm-duel__timer-fill" style={{ transform: `scaleX(${left / ROUND_LIMIT_MS})` }} />
          </div>
          {duel.phase === "revealed" && (
            <div className="gm-duel__next" ref={nextRef}>
              <Button onClick={next} icon="arrow-right">
                {duel.round + 1 >= duel.deck.length ? t("duel.seeResult") : t("duel.next")}
              </Button>
            </div>
          )}
          {/* Bouton-icône (la bande centrale doit rester fine) ; le texte reste lu par les lecteurs d'écran. */}
          <Button variant="ghost" icon="close" className="gm-duel__quit" onClick={onExit}>
            <span className="ui-visually-hidden">{t("duel.exit")}</span>
          </Button>
          <p className="ui-visually-hidden" aria-live="polite">
            {announce}
          </p>
        </div>
      </div>
    </div>
  );
}

interface HalfProps {
  player: DuelPlayer;
  question: DuelQuestion;
  duel: DuelState;
  now: number;
  lang: Lang;
  t: T;
  onTap(player: DuelPlayer, choice: 0 | 1): void;
}

/** La moitié d'écran d'un joueur : la question à l'endroit pour lui et ses deux boutons. */
function Half({ player, question, duel, now, lang, t, onTap }: HalfProps) {
  const revealed = duel.phase === "revealed";
  const result = revealed ? lastResult(duel) : null;
  const locked = !revealed && isLocked(duel, player, now);
  const won = result === player;
  const name = t(`duel.player.${player}`);
  const choices: [string, string] =
    question.kind === "older"
      ? [question.items[0].title[lang], question.items[1].title[lang]]
      : [t("duel.true"), t("duel.false")];
  const keys = player === 0 ? ["D", "F"] : ["J", "K"];

  let verdict = "";
  if (result !== null) {
    verdict = result === "none" ? t("duel.nobody") : won ? t("duel.youWin") : t("duel.tooLate", { player: t(`duel.player.${result}`) });
  }

  return (
    <section
      className="gm-duel__half"
      data-player={player}
      data-won={won ? "true" : undefined}
      data-locked={locked ? "true" : undefined}
      aria-label={t("duel.side", { player: name })}
    >
      {won && <span className="gm-duel__trail" key={`trail-${duel.round}`} aria-hidden="true" />}
      <div className="gm-duel__half-inner">
        <p className="gm-duel__who">
          <span className="gm-duel__who-name">{name}</span>
          <span className="gm-duel__who-score">{duel.scores[player]}</span>
        </p>

        <div className="gm-duel__prompt">
          <p className="gm-duel__kind">{question.kind === "older" ? t("duel.older") : t("duel.trueFalse")}</p>
          {question.kind === "truefalse" && (
            <>
              <p className="gm-duel__question">{question.question[lang]}</p>
              <p className="gm-duel__proposed">{t("duel.proposed", { answer: question.proposed[lang] })}</p>
            </>
          )}
        </div>

        {revealed ? (
          <div className="gm-duel__reveal">
            <p className="gm-duel__verdict">{verdict}</p>
            <p className="gm-duel__answer">{answerText(question, lang, t)}</p>
            {question.kind === "older" && (
              <p className="gm-duel__years">
                {t("duel.years", {
                  a: question.items[0].title[lang],
                  ya: question.items[0].year,
                  b: question.items[1].title[lang],
                  yb: question.items[1].year,
                })}
              </p>
            )}
            <p className="gm-duel__source">
              <span className="gm-duel__source-label">{t("duel.source")}</span> {question.sources.join(" · ")}
            </p>
          </div>
        ) : (
          <div className="gm-duel__choices">
            {([0, 1] as const).map((c) => {
              const tried = duel.wrong[player].includes(c);
              const off = locked || tried;
              return (
                <button
                  key={c}
                  type="button"
                  className="gm-duel__choice"
                  data-tried={tried ? "true" : undefined}
                  aria-disabled={off ? true : undefined}
                  onClick={() => !off && onTap(player, c)}
                >
                  <span className="gm-duel__choice-text">{choices[c]}</span>
                  <kbd className="gm-duel__kbd" aria-hidden="true">
                    {keys[c]}
                  </kbd>
                  {locked && !tried && (
                    <span
                      className="gm-duel__lock"
                      key={duel.lockedUntil[player]}
                      style={{ animationDuration: `${WRONG_LOCK_MS}ms` }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
            <p className="gm-duel__status" aria-live="polite">
              {locked ? t("duel.locked") : ""}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function answerText(q: DuelQuestion, lang: Lang, t: T): string {
  if (q.kind === "older") {
    const o = q.items[q.correctIndex];
    return t("duel.answerOlder", { title: o.title[lang], year: o.year });
  }
  return q.correctIndex === 0 ? t("duel.answerTrue") : t("duel.answerFalse", { answer: q.answer[lang] });
}
