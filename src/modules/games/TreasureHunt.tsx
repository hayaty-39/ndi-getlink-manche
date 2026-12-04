/**
 * Chasse au trésor (OU-3) — brief validé par Meymate :
 * concept : une remontée du temps dans l'abysse, chaque énigme résolue rallume une relique ;
 * point focal : la carte de l'énigme en cours, grande année en filigrane, constellation de 5 nœuds ;
 * moment « wow » : à la 5e, le portail s'ouvre sur l'objet secret (fondu seul si mouvement réduit).
 * Sauvegarde uniquement via StorageService ; reprise à l'énigme en cours après rechargement.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ProgressData } from "../../shared/contracts";
import type { GameServices } from "./sound/soundTypes";
import { Badge, Button, Card, PortalRings } from "../../shared/components";
import { treasureBadges, treasureSecret, type SourcedRiddle } from "../../content/games";
import { ensureGamesMessages } from "./games.messages";
import {
  huntView,
  isCorrect,
  MAX_HINTS,
  pointsFor,
  resetHunt,
  revealHint,
  solveRiddle,
} from "./huntLogic";
import "./TreasureHunt.css";

export interface TreasureHuntProps {
  services: GameServices;
  onExit(): void;
}

type Solved = { riddle: SourcedRiddle; points: number; last: boolean };

export function TreasureHunt({ services, onExit }: TreasureHuntProps) {
  const { storage, language, sound } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t = (key: string, vars?: Record<string, string | number>) => language.t(`games.${key}`, vars);

  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [wrong, setWrong] = useState<ReadonlySet<number>>(new Set());
  const [justSolved, setJustSolved] = useState<Solved | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const startedAt = useRef(Date.now());
  const questionRef = useRef<HTMLHeadingElement>(null);
  const finalRef = useRef<HTMLHeadingElement>(null);
  const solvedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    storage
      .getProgress()
      .then((p) => !cancelled && setProgress(p))
      .catch(() => {
        if (cancelled) return;
        setSaveError(true);
        setProgress({
          completedExhibitions: [],
          solvedRiddles: [],
          quizScore: 0,
          lastVisitedPage: "/hunt",
          badges: [],
          treasurePoints: 0,
          hintsUsed: {},
        });
      });
    return () => {
      cancelled = true;
    };
  }, [storage]);

  /** Applique un patch à l'écran tout de suite, puis le sauvegarde ; un échec est signalé, jamais caché. */
  const save = useCallback(
    (patch: Partial<ProgressData>) => {
      setProgress((p) => (p ? { ...p, ...patch } : p));
      storage.updateProgress(patch).then(
        () => setSaveError(false),
        () => setSaveError(true),
      );
    },
    [storage],
  );

  const view = progress ? huntView(progress) : null;
  const finished = Boolean(view?.finished) && justSolved === null;

  // Le bouton cliqué disparaît à la bonne réponse : le focus passe au message de réussite.
  useEffect(() => {
    if (justSolved) solvedRef.current?.focus();
  }, [justSolved]);

  // Le portail s'ouvre juste après l'arrivée sur l'écran final.
  useEffect(() => {
    if (!finished) return;
    finalRef.current?.focus();
    const id = window.setTimeout(() => setPortalOpen(true), 400);
    return () => window.clearTimeout(id);
  }, [finished]);

  if (!progress || !view) {
    return (
      <div className="gm-hunt" aria-busy="true">
        <p className="gm-hunt__loading">{t("loading")}</p>
      </div>
    );
  }

  const current = justSolved?.riddle ?? view.current;

  const choose = (index: number) => {
    if (!view.current || justSolved) return;
    const riddle = view.current;
    if (!isCorrect(riddle, index)) {
      sound?.play("wrong");
      setWrong((w) => new Set(w).add(index));
      return;
    }
    sound?.play("correct");
    const patch = solveRiddle(progress, riddle.id);
    if (!patch) return;
    const points = pointsFor(progress, riddle.id);
    const last = huntView({ ...progress, ...patch }).finished;
    save(patch);
    setJustSolved({ riddle, points, last });
    if (last) {
      void storage
        .addScore({
          id: crypto.randomUUID(),
          game: "treasure",
          label: t("hunt.scoreLabel"),
          score: patch.treasurePoints,
          correct: view.riddles.length,
          total: view.riddles.length,
          durationMs: Date.now() - startedAt.current,
          lang,
          createdAt: Date.now(),
        })
        .catch(() => setSaveError(true));
    }
  };

  const next = () => {
    setJustSolved(null);
    setWrong(new Set());
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const hint = () => {
    if (!view.current) return;
    const patch = revealHint(progress, view.current.id);
    if (patch) save(patch);
  };

  const restart = () => {
    save(resetHunt(progress));
    setPortalOpen(false);
    setWrong(new Set());
    startedAt.current = Date.now();
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const header = (
    <header className="gm-hunt__header">
      <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
        {t("back")}
      </Button>
    </header>
  );

  const errorBanner = saveError ? (
    <p className="gm-hunt__error" role="alert">
      {t("saveError")}
    </p>
  ) : null;

  if (finished) {
    return (
      <div className="gm-hunt gm-hunt--final">
        {header}
        {errorBanner}
        <div className="gm-final">
          <div className="gm-final__portal">
            <PortalRings opening={portalOpen} />
          </div>
          <div className="gm-final__intro">
            <p className="gm-hunt__eyebrow">{t("hunt.finalEyebrow")}</p>
            <h1 className="gm-final__title" ref={finalRef} tabIndex={-1}>
              {t("hunt.finalTitle")}
            </h1>
            <p className="gm-final__score">
              <span className="gm-final__score-value">{view.totalPoints}</span>
              <span className="gm-final__score-label">{t("hunt.total")}</span>
            </p>
            <p className="gm-hunt__lead">{t("hunt.finalLead")}</p>
          </div>

          <Card as="section" accent="var(--gold-400)" projection className="gm-final__secret" >
            <div className="gm-final__secret-head">
              <h2 className="gm-final__secret-title">
                <span className="gm-final__secret-eyebrow">{t("hunt.secretTitle")}</span>
                {treasureSecret.title[lang]}
              </h2>
              <Badge variant="projection">{t("hunt.projection")}</Badge>
            </div>
            <p>{treasureSecret.description[lang]}</p>
          </Card>

          <section className="gm-final__badges" aria-labelledby="gm-badges-title">
            <h2 id="gm-badges-title" className="gm-final__badges-title">
              {t("hunt.badgesTitle")}
            </h2>
            <ul className="gm-final__badge-list">
              {view.riddles.map((r) => (
                <li key={r.id}>
                  <Badge variant="accent">{treasureBadges[r.id]?.[lang] ?? r.id}</Badge>
                  <span className="gm-final__badge-year">{r.year}</span>
                </li>
              ))}
              <li>
                <Badge variant="projection">{treasureSecret.badge[lang]}</Badge>
              </li>
            </ul>
          </section>

          <div className="gm-final__actions">
            <Button variant="secondary" onClick={restart}>
              {t("hunt.restart")}
            </Button>
            <Button onClick={onExit}>{t("back")}</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!current) return null;
  const index = view.riddles.findIndex((r) => r.id === current.id);
  const hintsShown = justSolved ? (progress.hintsUsed[current.id] ?? 0) : view.hintsUsed;
  const revealed = current.hints.slice(0, Math.min(MAX_HINTS, hintsShown));

  return (
    <div className="gm-hunt">
      {header}
      {errorBanner}
      <span className="gm-hunt__watermark" aria-hidden="true">
        {current.year}
      </span>

      <div className="gm-hunt__intro">
        <p className="gm-hunt__eyebrow">{t("hunt.eyebrow")}</p>
        <h1 className="gm-hunt__title">{t("hunt.title")}</h1>
        <p className="gm-hunt__lead">{t("hunt.lead")}</p>
      </div>

      <ol className="gm-constellation" aria-label={t("hunt.progressLabel")}>
        {view.riddles.map((r, i) => {
          const state = view.solved.has(r.id) ? "solved" : r.id === current.id ? "current" : "locked";
          return (
            <li
              key={r.id}
              className="gm-constellation__node"
              data-state={state}
              aria-current={state === "current" ? "step" : undefined}
            >
              <span className="gm-constellation__dot" aria-hidden="true" />
              <span className="gm-constellation__year" aria-hidden="true">
                {r.year}
              </span>
              <span className="ui-visually-hidden">
                {t("hunt.node", { n: i + 1, state: t(`hunt.node.${state}`) })}
              </span>
            </li>
          );
        })}
      </ol>

      <Card as="section" accent="var(--gold-400)" className="gm-riddle">
        <div className="gm-riddle__top">
          <p className="gm-riddle__count">{t("hunt.riddleOf", { n: index + 1, total: view.riddles.length })}</p>
          <p className="gm-riddle__points" aria-live="polite">
            <span className="gm-riddle__points-value">{justSolved ? justSolved.points : view.potentialPoints}</span>
            <span className="gm-riddle__points-label">{t("hunt.points")}</span>
          </p>
        </div>

        <h2 className="gm-riddle__question" ref={questionRef} tabIndex={-1}>
          {current.question[lang]}
        </h2>

        {revealed.length > 0 && (
          <div className="gm-hints">
            <h3 className="gm-hints__title">{t("hunt.hintsTitle")}</h3>
            <ol className="gm-hints__list">
              {revealed.map((h, i) => (
                <li key={i} className="gm-hints__item">
                  <span className="gm-hints__label">{t("hunt.hintN", { n: i + 1 })}</span> {h[lang]}
                </li>
              ))}
            </ol>
          </div>
        )}

        {justSolved ? (
          <div className="gm-solved" role="status" ref={solvedRef} tabIndex={-1}>
            <p className="gm-solved__answer">{t("hunt.correct", { answer: current.answer[lang] })}</p>
            <p className="gm-solved__reward">
              <span className="gm-solved__points">{t("hunt.earned", { points: justSolved.points })}</span>
              <Badge variant="accent">
                {t("hunt.badgeEarned", { badge: treasureBadges[current.id]?.[lang] ?? current.id })}
              </Badge>
            </p>
            <p className="gm-solved__source">
              <span className="gm-solved__source-label">{t("hunt.source")}</span> {current.source}
            </p>
            <Button onClick={next} icon="arrow-right">
              {justSolved.last ? t("hunt.openPortal") : t("hunt.next")}
            </Button>
          </div>
        ) : (
          <>
            <ul className="gm-choices" aria-label={t("hunt.choicesLabel")}>
              {(current.choices ?? []).map((c, i) => (
                <li key={i}>
                  <Button
                    variant="secondary"
                    className="gm-choices__btn"
                    data-wrong={wrong.has(i) ? "true" : undefined}
                    // aria-disabled (pas disabled) : le bouton garde le focus clavier après une erreur.
                    aria-disabled={wrong.has(i) ? true : undefined}
                    onClick={() => !wrong.has(i) && choose(i)}
                  >
                    {c[lang]}
                  </Button>
                </li>
              ))}
            </ul>
            <p className="gm-feedback" role="status" aria-live="polite">
              {wrong.size > 0 ? t("hunt.wrong") : ""}
            </p>
            <Button variant="ghost" onClick={hint} disabled={view.hintsUsed >= MAX_HINTS}>
              {view.hintsUsed >= MAX_HINTS ? t("hunt.noMoreHints") : t("hunt.hint")}
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
