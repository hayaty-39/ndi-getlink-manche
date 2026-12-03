/**
 * Défi en famille (OU-4) — brief validé par Meymate :
 * concept : le duel des deux lanternes, deux équipes sur un seul appareil ;
 * point focal : la carte de la question et son grand chrono (20 → 0) dans un anneau doré qui se vide ;
 * moment « wow » : la lanterne gagnante s'allume en grand (les deux en cas d'égalité).
 * Décisions : 1 point par bonne réponse ; sauvegarde à la fin seulement (addScore par équipe + record quizScore) ;
 * le chrono continue onglet caché ; un changement de langue s'applique à la question suivante.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from "react";
import type { Lang, QuizQuestion } from "../../shared/contracts";
import type { GameServices } from "./sound/soundTypes";
import { Badge, Button, Card } from "../../shared/components";
import { QUIZ_TIME_LIMIT_MS } from "../../content/games";
import { ensureGamesMessages } from "./games.messages";
import {
  answerQuestion,
  createQuizMatch,
  currentQuestionId,
  currentTeam,
  isFinished,
  questionsPlayedBy,
  winner,
  type QuizMatchState,
  type TeamIndex,
} from "./quizMatch";
import { isTimeUp, remainingMs, secondsLeft } from "./quizTimer";
import {
  ANNOUNCED_SECONDS,
  bestQuizScore,
  cleanTeamName,
  findQuestion,
  lanternGlow,
  matchScoreEntries,
  isDefaultTeamName,
  MAX_TEAM_NAME,
  pluralKey,
  quizOrder,
} from "./quizLogic";
import "./FamilyChallenge.css";

export interface FamilyChallengeProps {
  services: GameServices;
  onExit(): void;
}

type Phase = "setup" | "handoff" | "question" | "feedback" | "results";

interface Feedback {
  question: QuizQuestion;
  team: TeamIndex;
  choice: number | null;
  correct: boolean;
}

const TICK_MS = 200;
const RING_RADIUS = 44;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const TEAMS: readonly TeamIndex[] = [0, 1];

export function FamilyChallenge({ services, onExit }: FamilyChallengeProps) {
  const { storage, language, sound } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t = (key: string, vars?: Record<string, string | number>) => language.t(`games.${key}`, vars);
  const defaultName = (team: TeamIndex) => t("quiz.teamDefault", { n: team + 1 });

  const [phase, setPhase] = useState<Phase>("setup");
  // null = champ jamais modifié : on affiche le nom par défaut dans la langue courante.
  const [names, setNames] = useState<[string | null, string | null]>([null, null]);
  const [match, setMatch] = useState<QuizMatchState | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [questionLang, setQuestionLang] = useState<Lang>(lang);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [announce, setAnnounce] = useState("");
  const [saveError, setSaveError] = useState(false);
  const matchStartedAt = useRef(0);
  const announced = useRef(new Set<number>());
  const headingRef = useRef<HTMLHeadingElement>(null);

  // À chaque nouvel écran, le focus va sur son titre (lecteurs d'écran et clavier).
  useEffect(() => {
    headingRef.current?.focus();
  }, [phase]);

  // Chrono : tourne seulement pendant une question (et continue si l'onglet est caché : on recalcule depuis startedAt).
  useEffect(() => {
    if (phase !== "question") return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  const question = match ? findQuestion(currentQuestionId(match)) : undefined;

  const submit = (choice: number | null) => {
    if (phase !== "question" || !match || !question) return;
    const team = currentTeam(match);
    const next = answerQuestion(match, question, choice, Date.now() - startedAt);
    const answer = next.answers[next.answers.length - 1];
    setMatch(next);
    const correct = answer?.correct ?? false;
    // Temps écoulé (choice null) : pas de son, ce n'est pas une réponse.
    if (correct) sound?.play("correct");
    else if (choice !== null) sound?.play("wrong");
    setFeedback({ question, team, choice, correct });
    setAnnounce("");
    setPhase("feedback");
  };

  // Annonces à 10 s et 5 s, puis réponse vide (0 point) quand le temps est écoulé.
  useEffect(() => {
    if (phase !== "question") return;
    if (isTimeUp(startedAt, now)) {
      submit(null);
      return;
    }
    const s = secondsLeft(startedAt, now);
    if (ANNOUNCED_SECONDS.includes(s) && !announced.current.has(s)) {
      announced.current.add(s);
      setAnnounce(t("quiz.secondsLeft", { s }));
    }
    // submit et t changent à chaque rendu : on ne réagit qu'au temps qui passe.
  }, [phase, now, startedAt]);

  const start = (event: FormEvent) => {
    event.preventDefault();
    const teamNames: [string, string] = [
      cleanTeamName(names[0] ?? "", defaultName(0)),
      cleanTeamName(names[1] ?? "", defaultName(1)),
    ];
    // Un nom resté par défaut reste « non saisi » : il suivra la langue (Équipe 1 / Team 1).
    setNames([
      isDefaultTeamName(teamNames[0], 0) ? null : teamNames[0],
      isDefaultTeamName(teamNames[1], 1) ? null : teamNames[1],
    ]);
    setMatch(createQuizMatch(teamNames, quizOrder()));
    setFeedback(null);
    setSaveError(false);
    matchStartedAt.current = Date.now();
    setPhase("handoff");
  };

  const ready = () => {
    const time = Date.now();
    announced.current = new Set();
    setStartedAt(time);
    setNow(time);
    setQuestionLang(lang);
    setPhase("question");
  };

  /** Sauvegarde de fin de partie, uniquement via StorageService ; un échec est signalé, jamais caché. */
  const saveResults = (final: QuizMatchState) => {
    const entries = matchScoreEntries(final, {
      lang,
      durationMs: Date.now() - matchStartedAt.current,
      now: Date.now(),
      makeId: () => crypto.randomUUID(),
    });
    const fail = () => setSaveError(true);
    for (const entry of entries) void storage.addScore(entry).catch(fail);
    storage
      .getProgress()
      .then((p) => {
        const best = bestQuizScore(final, p.quizScore);
        return best > p.quizScore ? storage.updateProgress({ quizScore: best }) : undefined;
      })
      .catch(fail);
  };

  const next = () => {
    if (!match) return;
    setFeedback(null);
    if (isFinished(match)) {
      saveResults(match);
      setPhase("results");
    } else {
      setPhase("handoff");
    }
  };

  const replay = () => {
    setMatch(null);
    setFeedback(null);
    setPhase("setup");
  };

  const header = (
    <header className="gm-quiz__header">
      <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
        {t("back")}
      </Button>
    </header>
  );

  const errorBanner = saveError ? (
    <p className="gm-quiz__error" role="alert">
      {t("saveError")}
    </p>
  ) : null;

  /* ---------- Départ : noms des équipes et règles ---------- */
  if (phase === "setup" || !match) {
    return (
      <div className="gm-quiz">
        {header}
        <div className="gm-quiz__intro">
          <p className="gm-quiz__eyebrow">{t("quiz.eyebrow")}</p>
          <h1 className="gm-quiz__title" ref={headingRef} tabIndex={-1}>
            {t("quiz.title")}
          </h1>
          <p className="gm-quiz__lead">{t("quiz.lead")}</p>
        </div>

        <form className="gm-setup" onSubmit={start}>
          <div className="gm-setup__teams">
            {TEAMS.map((team) => (
              <div key={team} className="gm-setup__field" data-team={team}>
                <span className="gm-lantern gm-lantern--small" aria-hidden="true" style={glowStyle(0.35)}>
                  <span className="gm-lantern__glow" />
                  <span className="gm-lantern__core" />
                </span>
                <label className="gm-setup__label" htmlFor={`gm-team-${team}`}>
                  {t("quiz.teamLabel", { n: team + 1 })}
                </label>
                <input
                  id={`gm-team-${team}`}
                  className="gm-setup__input"
                  type="text"
                  maxLength={MAX_TEAM_NAME}
                  autoComplete="off"
                  aria-describedby="gm-team-hint"
                  value={names[team] ?? defaultName(team)}
                  onChange={(e) => {
                    const value = e.target.value;
                    setNames((n) => (team === 0 ? [value, n[1]] : [n[0], value]));
                  }}
                />
              </div>
            ))}
          </div>
          <p id="gm-team-hint" className="gm-setup__hint">
            {t("quiz.teamHint")}
          </p>

          {/* « Commencer » juste sous les noms (idée de Khadije) : visible sans défiler sur téléphone,
              et dans le bon ordre au clavier. Les règles restent lisibles en dessous. */}
          <div>
            <Button type="submit" icon="arrow-right">
              {t("quiz.start")}
            </Button>
          </div>

          <Card as="section" className="gm-rules">
            <h2 className="gm-rules__title">{t("quiz.rulesTitle")}</h2>
            <ul className="gm-rules__list">
              <li>{t("quiz.rule1")}</li>
              <li>{t("quiz.rule2")}</li>
              <li>{t("quiz.rule3")}</li>
            </ul>
          </Card>
        </form>
      </div>
    );
  }

  const total = match.questionIds.length;
  /** Nom affiché : un nom par défaut est traduit dans la langue courante, un nom saisi est gardé tel quel. */
  const teamName = (team: TeamIndex) =>
    isDefaultTeamName(match.teamNames[team], team) ? defaultName(team) : match.teamNames[team];
  const scoreboard = (
    <section className="gm-scoreboard" aria-label={t("quiz.scoreboard")}>
      {TEAMS.map((team) => {
        const active = (phase === "handoff" || phase === "question") && currentTeam(match) === team;
        return (
          <div
            key={team}
            className="gm-scoreboard__team"
            data-team={team}
            data-active={active ? "true" : undefined}
            aria-current={active ? "true" : undefined}
          >
            <span className="gm-lantern" aria-hidden="true" style={glowStyle(lanternGlow(match, team))}>
              <span className="gm-lantern__glow" />
              <span className="gm-lantern__core" />
            </span>
            <span className="gm-scoreboard__name" aria-hidden="true">
              {teamName(team)}
            </span>
            <span className="gm-scoreboard__score" aria-hidden="true">
              {match.scores[team]}
            </span>
            <span className="ui-visually-hidden">
              {t(`quiz.teamScore.${pluralKey(lang, match.scores[team])}`, { team: teamName(team), score: match.scores[team] })}
            </span>
          </div>
        );
      })}
    </section>
  );

  /* ---------- Résultats ---------- */
  if (phase === "results") {
    const result = winner(match);
    const lit = (team: TeamIndex) => result === "tie" || result === team;
    return (
      <div className="gm-quiz gm-quiz--results">
        {header}
        {errorBanner}
        <div className="gm-results">
          <div className="gm-results__lanterns" aria-hidden="true">
            {TEAMS.map((team) => (
              <span
                key={team}
                className="gm-lantern gm-lantern--big"
                data-team={team}
                data-lit={lit(team) ? "true" : undefined}
                style={glowStyle(lit(team) ? 1 : 0)}
              >
                <span className="gm-lantern__glow" />
                <span className="gm-lantern__core" />
              </span>
            ))}
          </div>
          <div className="gm-results__intro">
            <p className="gm-quiz__eyebrow">{t("quiz.resultsEyebrow")}</p>
            <h1 className="gm-results__title" ref={headingRef} tabIndex={-1}>
              {result === "tie" || result === null
                ? t("quiz.tie")
                : t("quiz.winner", { team: teamName(result) })}
            </h1>
          </div>
          <ul className="gm-results__scores">
            {TEAMS.map((team) => (
              <li key={team} className="gm-results__team" data-team={team} data-lit={lit(team) ? "true" : undefined}>
                <span className="gm-results__name">{teamName(team)}</span>
                <span className="gm-results__value">
                  {match.scores[team]} <span className="gm-results__unit">{t(`quiz.points.${pluralKey(lang, match.scores[team])}`)}</span>
                </span>
                <span className="gm-results__detail">
                  {t(`quiz.correctOf.${pluralKey(lang, match.correctCounts[team])}`, {
                    correct: match.correctCounts[team],
                    total: questionsPlayedBy(match, team),
                  })}
                </span>
              </li>
            ))}
          </ul>
          <div className="gm-results__actions">
            <Button variant="secondary" onClick={replay}>
              {t("quiz.replay")}
            </Button>
            <Button onClick={onExit}>{t("back")}</Button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- « Au tour de… » : on se passe l'appareil ---------- */
  if (phase === "handoff") {
    const team = currentTeam(match);
    return (
      <div className="gm-quiz">
        {header}
        {scoreboard}
        <Card as="section" className="gm-handoff">
          <p className="gm-quiz__eyebrow">{t("quiz.questionOf", { n: match.index + 1, total })}</p>
          <h1 className="gm-handoff__title" ref={headingRef} tabIndex={-1}>
            <span className="gm-handoff__turn">{t("quiz.turnOf")}</span>
            <span className="gm-handoff__team" data-team={team}>
              {teamName(team)}
            </span>
          </h1>
          <p className="gm-quiz__lead">{t("quiz.passDevice", { team: teamName(team) })}</p>
          <div>
            <Button onClick={ready} icon="arrow-right">
              {t("quiz.ready")}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  /* ---------- Question (chrono) ou correction ---------- */
  const shown = feedback?.question ?? question;
  if (!shown) return null;
  const qLang = questionLang;
  const left = phase === "question" ? remainingMs(startedAt, now) : 0;
  const seconds = Math.ceil(left / 1000);
  const team = feedback?.team ?? currentTeam(match);
  const number = feedback ? match.index : match.index + 1;

  return (
    <div className="gm-quiz">
      {header}
      {errorBanner}
      {scoreboard}
      <Card as="section" accent={team === 0 ? "var(--gold-400)" : "var(--cyan-300)"} className="gm-question">
        <div className="gm-question__top">
          <div className="gm-question__meta">
            <p className="gm-question__count">{t("quiz.questionOf", { n: number, total })}</p>
            <Badge>{t(`quiz.level.${shown.level}`)}</Badge>
          </div>
          {phase === "question" && (
            <div className="gm-timer" aria-hidden="true">
              <svg className="gm-timer__ring" viewBox="0 0 100 100">
                <circle className="gm-timer__track" cx="50" cy="50" r={RING_RADIUS} />
                <circle
                  className="gm-timer__fill"
                  cx="50"
                  cy="50"
                  r={RING_RADIUS}
                  strokeDasharray={RING_LENGTH}
                  strokeDashoffset={RING_LENGTH * (1 - left / QUIZ_TIME_LIMIT_MS)}
                />
              </svg>
              <span className="gm-timer__value" data-urgent={seconds <= 5 ? "true" : undefined}>
                {seconds}
              </span>
            </div>
          )}
        </div>
        <p className="ui-visually-hidden" aria-live="polite">
          {announce}
        </p>

        <h2 className="gm-question__text" ref={phase === "question" ? headingRef : undefined} tabIndex={-1}>
          {shown.text[qLang]}
        </h2>

        {feedback ? (
          <FeedbackPanel
            feedback={feedback}
            lang={qLang}
            teamName={teamName(feedback.team)}
            last={isFinished(match)}
            t={t}
            onNext={next}
          />
        ) : (
          <ul className="gm-choices" aria-label={t("quiz.choicesLabel")}>
            {shown.choices.map((c, i) => (
              <li key={i}>
                <Button variant="secondary" className="gm-choices__btn" onClick={() => submit(i)}>
                  {c[qLang]}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function glowStyle(glow: number): CSSProperties {
  return { "--gm-glow": glow.toFixed(3) } as CSSProperties;
}

interface FeedbackPanelProps {
  feedback: Feedback;
  lang: Lang;
  teamName: string;
  last: boolean;
  t(key: string, vars?: Record<string, string | number>): string;
  onNext(): void;
}

function FeedbackPanel({ feedback, lang, teamName, last, t, onNext }: FeedbackPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const { question, choice, correct } = feedback;
  const verdict = correct ? t("quiz.right", { team: teamName }) : choice === null ? t("quiz.timeUp") : t("quiz.wrong");
  return (
    <div className="gm-verdict" data-correct={correct ? "true" : "false"} role="status" ref={ref} tabIndex={-1}>
      <p className="gm-verdict__result">{verdict}</p>
      <p className="gm-verdict__answer">
        {t("quiz.answerWas", { answer: question.choices[question.correctIndex][lang] })}
      </p>
      {question.source && (
        <p className="gm-verdict__source">
          <span className="gm-verdict__source-label">{t("quiz.source")}</span> {question.source}
        </p>
      )}
      <div>
        <Button onClick={onNext} icon="arrow-right">
          {last ? t("quiz.seeResults") : t("quiz.next")}
        </Button>
      </div>
    </div>
  );
}
