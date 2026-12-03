/**
 * Lampe torche (ME-7) — brief validé par Meymate :
 * concept : « la réserve du musée, la nuit » ; le doigt ou la souris devient une lampe torche ;
 * point focal : le cercle de lumière dorée, la consigne « Trouve : … » et le chrono de 30 s ;
 * moment « wow » : la bonne relique trouvée, la lumière s'ouvre sur toute la réserve, les étoiles s'allument.
 * Décisions : objets = reliques du musée (on ne cherche que des faits réels, projections en leurres étiquetées) ;
 * clavier : flèches, Entrée, H ; mouvement réduit = lampe plus large et fixe ; sauvegarde à la fin (game "torch").
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import type { Lang, MuseumObject } from "../../shared/contracts";
import type { GameServices } from "./sound/soundTypes";
import { Button } from "../../shared/components";
import { ensureGamesMessages } from "./games.messages";
import { pluralKey } from "./quizLogic";
import {
  applyHint,
  buildLevels,
  createTorchGame,
  currentLevel,
  expireLevel,
  foundCount,
  isLit,
  itemUnderLamp,
  lampRadius,
  LEVEL_TIME_MS,
  levelMsLeft,
  moveLamp,
  nextLevel,
  pick,
  TORCH_LEVELS,
  totalStars,
  type Point,
  type TorchState,
} from "./torchLogic";
import "./TorchHunt.css";

export interface TorchHuntProps {
  services: GameServices;
  onExit(): void;
}

type T = (key: string, vars?: Record<string, string | number>) => string;

const TICK_MS = 200;
const START_LAMP: Point = { x: 0.5, y: 0.5 };
const ARROWS: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function TorchHunt({ services, onExit }: TorchHuntProps) {
  const { storage, language, sound } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const t: T = (key, vars) => language.t(`games.${key}`, vars);

  const [game, setGame] = useState<TorchState | null>(null);
  const [lamp, setLamp] = useState<Point>(START_LAMP);
  const [now, setNow] = useState(0);
  const [levelLang, setLevelLang] = useState<Lang>(lang);
  const [saveError, setSaveError] = useState(false);
  const startedAt = useRef(0);
  const saved = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const phase = game?.phase ?? "intro";
  const level = game ? currentLevel(game) : null;
  const radius = level && game ? lampRadius(level, game.hintUsed, reducedMotion) : 0;

  useEffect(() => {
    if (phase === "intro" || phase === "finished") headingRef.current?.focus();
    if (phase === "searching") sceneRef.current?.focus();
    if (phase === "levelEnd") endRef.current?.querySelector("button")?.focus();
  }, [phase, game?.level]);

  // Sons (ME-8) : relique trouvée = bonne réponse ; objet faux choisi = mauvaise réponse.
  const heard = useRef({ results: 0, wrong: 0 });
  useEffect(() => {
    if (!game) return;
    const results = game.results.length;
    const wrong = game.wrongPicks.length;
    if (results > heard.current.results && game.results[results - 1]?.found) sound?.play("correct");
    else if (wrong > heard.current.wrong) sound?.play("wrong");
    heard.current = { results, wrong };
  }, [game, sound]);

  useEffect(() => {
    if (phase !== "searching") return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (game?.phase === "searching") {
      const expired = expireLevel(game, now);
      if (expired !== game) setGame(expired);
    }
  }, [game, now]);

  const start = () => {
    const time = Date.now();
    saved.current = false;
    startedAt.current = time;
    setSaveError(false);
    setLevelLang(lang);
    setLamp(START_LAMP);
    setNow(time);
    setGame(createTorchGame(buildLevels(), time));
  };

  /** Sauvegarde de fin de partie, uniquement via StorageService ; un échec est signalé, jamais caché. */
  const saveResult = (final: TorchState) => {
    if (saved.current) return;
    saved.current = true;
    void storage
      .addScore({
        id: crypto.randomUUID(),
        game: "torch",
        label: t("torch.scoreLabel"),
        score: totalStars(final),
        correct: foundCount(final),
        total: final.levels.length,
        durationMs: Date.now() - startedAt.current,
        lang,
        createdAt: Date.now(),
      })
      .catch(() => setSaveError(true));
  };

  const choose = useCallback(
    (itemId: string, at: Point) => {
      const time = Date.now();
      setNow(time);
      setGame((g) => (g ? pick(g, itemId, at, radius, time) : g));
    },
    [radius],
  );

  const next = () => {
    if (!game) return;
    const time = Date.now();
    const after = nextLevel(game, time);
    if (after.phase === "finished") saveResult(after);
    setLevelLang(lang);
    setLamp(START_LAMP);
    setNow(time);
    setGame(after);
  };

  /** Position du pointeur (doigt ou souris) dans la scène, en coordonnées 0..1. */
  const lampFromPointer = (e: { clientX: number; clientY: number }): Point | null => {
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const onSceneKey = (e: KeyboardEvent) => {
    if (!game || game.phase !== "searching" || !level) return;
    const arrow = ARROWS[e.key];
    if (arrow) {
      e.preventDefault();
      setLamp((l) => moveLamp(l, arrow[0], arrow[1]));
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const item = itemUnderLamp(level, lamp, radius);
      if (item) choose(item.object.id, lamp);
      return;
    }
    if (e.key.toLowerCase() === "h") {
      e.preventDefault();
      setGame((g) => (g ? applyHint(g) : g));
    }
  };

  // Objets éclairés, annoncés aux lecteurs d'écran quand l'ensemble change.
  const litTitles = useMemo(() => {
    if (!level || phase !== "searching") return "";
    return level.items
      .filter((i) => isLit(i, lamp, radius))
      .map((i) => `${i.object.title[levelLang]} (${i.object.year})`)
      .join(", ");
  }, [level, lamp, radius, phase, levelLang]);

  const errorBanner = saveError ? (
    <p className="gm-torch__error" role="alert">
      {t("saveError")}
    </p>
  ) : null;

  /* ---------- Accueil ---------- */
  if (!game) {
    return (
      <div className="gm-torch">
        <header className="gm-torch__header">
          <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
            {t("torch.exit")}
          </Button>
        </header>
        <div className="gm-torch__intro">
          <p className="gm-torch__eyebrow">{t("torch.eyebrow")}</p>
          <h1 className="gm-torch__title" ref={headingRef} tabIndex={-1}>
            {t("torch.title")}
          </h1>
          <p className="gm-torch__lead">{t("torch.lead")}</p>
          <div className="gm-torch__teaser" aria-hidden="true">
            <span className="gm-torch__teaser-beam" />
          </div>
          <div>
            <Button onClick={start} icon="arrow-right">
              {t("torch.start")}
            </Button>
          </div>
          <ul className="gm-torch__rules">
            <li>{t("torch.rule1")}</li>
            <li>{t("torch.rule2")}</li>
            <li>{t("torch.rule3")}</li>
            <li className="gm-torch__keys-hint">{t("torch.keys")}</li>
          </ul>
        </div>
      </div>
    );
  }

  /* ---------- Résultat ---------- */
  if (game.phase === "finished") {
    const stars = totalStars(game);
    const found = foundCount(game);
    const max = game.levels.length * 3;
    return (
      <div className="gm-torch gm-torch--result">
        {errorBanner}
        <div className="gm-torch__result">
          <p className="gm-torch__eyebrow">{t("torch.resultEyebrow")}</p>
          <h1 className="gm-torch__title" ref={headingRef} tabIndex={-1}>
            {t(`torch.resultTitle.${pluralKey(lang, found)}`, { found, total: game.levels.length })}
          </h1>
          <p className="gm-torch__total">
            <span className="gm-torch__total-value">{stars}</span>
            <span className="gm-torch__total-label">{t("torch.totalStars", { max })}</span>
          </p>
          <ol className="gm-torch__recap">
            {game.results.map((r, i) => {
              const target = game.levels[i]?.target;
              if (!target) return null;
              return (
                <li key={r.targetId} className="gm-torch__recap-item" data-found={r.found ? "true" : "false"}>
                  <RelicIcon object={target} />
                  <span className="gm-torch__recap-name">
                    {target.title[lang]} ({target.year})
                  </span>
                  <Stars n={r.stars} label={t(`torch.stars.${pluralKey(lang, r.stars)}`, { n: r.stars })} />
                </li>
              );
            })}
          </ol>
          <div className="gm-torch__actions">
            <Button variant="secondary" onClick={start}>
              {t("torch.replay")}
            </Button>
            <Button onClick={onExit}>{t("torch.exit")}</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!level) return null;
  const result = game.phase === "levelEnd" ? game.results[game.results.length - 1] : undefined;
  // En fin de niveau, le chrono reste figé sur le temps qu'il restait au moment de la trouvaille.
  const left = game.phase === "searching" ? levelMsLeft(game, now) : Math.max(0, LEVEL_TIME_MS - (result?.elapsedMs ?? LEVEL_TIME_MS));
  const seconds = Math.ceil(left / 1000);
  const lastWrong = game.wrongPicks[game.wrongPicks.length - 1];
  const wrongObject = lastWrong ? level.items.find((i) => i.object.id === lastWrong)?.object : undefined;

  const lampStyle = {
    "--gm-lx": `${lamp.x * 100}%`,
    "--gm-ly": `${lamp.y * 100}%`,
    "--gm-lr": `${radius * 200}%`,
  } as CSSProperties;

  return (
    <div className="gm-torch gm-torch--play" data-phase={game.phase}>
      {errorBanner}
      <div className="gm-torch__hud">
        <div className="gm-torch__mission">
          <p className="gm-torch__level">{t("torch.level", { n: game.level + 1, total: TORCH_LEVELS })}</p>
          <p className="gm-torch__find">
            <RelicIcon object={level.target} />
            <span>
              <span className="gm-torch__find-label">{t("torch.find")}</span>{" "}
              <strong className="gm-torch__find-title">{level.target.title[levelLang]}</strong>{" "}
              <span className="gm-torch__find-year">{level.target.year}</span>
            </span>
          </p>
        </div>
        <div className="gm-torch__clock">
          <span className="gm-torch__seconds" data-urgent={seconds <= 5 && game.phase === "searching" ? "true" : undefined}>
            {t("torch.seconds", { s: seconds })}
          </span>
          <div
            className="gm-torch__timer"
            role="progressbar"
            aria-label={t("torch.timeLeft")}
            aria-valuemin={0}
            aria-valuemax={LEVEL_TIME_MS / 1000}
            aria-valuenow={seconds}
          >
            <span className="gm-torch__timer-fill" style={{ transform: `scaleX(${left / LEVEL_TIME_MS})` }} />
          </div>
        </div>
      </div>

      <div
        ref={sceneRef}
        className="gm-torch__scene"
        style={lampStyle}
        tabIndex={0}
        role="application"
        aria-label={t("torch.sceneLabel")}
        data-hint={game.hintUsed ? "true" : undefined}
        onKeyDown={onSceneKey}
        onPointerMove={(e) => {
          const p = lampFromPointer(e);
          if (p && game.phase === "searching") setLamp(p);
        }}
        onPointerDown={(e) => {
          const p = lampFromPointer(e);
          if (p && game.phase === "searching") setLamp(p);
        }}
      >
        <svg className="gm-torch__shelves" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[31, 61, 91].map((y) => (
            <line key={y} x1="2" x2="98" y1={y} y2={y} />
          ))}
          {[2, 98].map((x) => (
            <line key={x} x1={x} x2={x} y1="4" y2="96" />
          ))}
        </svg>
        {level.items.map((item) => (
          <button
            key={item.object.id}
            type="button"
            className="gm-torch__item"
            data-projection={item.object.isProjection ? "true" : undefined}
            data-target={game.phase === "levelEnd" && item.object.id === level.target.id ? "true" : undefined}
            style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => game.phase === "searching" && choose(item.object.id, lamp)}
          >
            <RelicIcon object={item.object} />
            {item.object.isProjection && <span className="gm-torch__item-tag">{t("torch.projection")}</span>}
          </button>
        ))}
        <span className="gm-torch__dark" aria-hidden="true">
          <span className="gm-torch__beam" />
        </span>
      </div>

      <p className="ui-visually-hidden" aria-live="polite">
        {game.phase === "searching" ? (litTitles ? t("torch.lit", { items: litTitles }) : t("torch.litNothing")) : ""}
      </p>

      {game.phase === "searching" ? (
        <div className="gm-torch__controls">
          <p className="gm-torch__feedback" role="status">
            {wrongObject
              ? `${t("torch.wrong", { title: wrongObject.title[levelLang], year: wrongObject.year })}${
                  wrongObject.isProjection ? ` · ${t("torch.projection")}` : ""
                }`
              : ""}
          </p>
          <Button variant="ghost" onClick={() => setGame((g) => (g ? applyHint(g) : g))} disabled={game.hintUsed}>
            {game.hintUsed ? t("torch.hintUsed") : t("torch.hint")}
          </Button>
        </div>
      ) : (
        result && (
          <div className="gm-torch__end" ref={endRef} role="status">
            <p className="gm-torch__end-title">
              {result.found
                ? t("torch.found", { title: level.target.title[levelLang], year: level.target.year })
                : t("torch.notFound", { title: level.target.title[levelLang], year: level.target.year })}
            </p>
            <Stars
              n={result.stars}
              animate
              label={t(`torch.stars.${pluralKey(levelLang, result.stars)}`, { n: result.stars })}
            />
            {level.target.source && (
              <p className="gm-torch__source">
                <span className="gm-torch__source-label">{t("torch.source")}</span> {level.target.source}
              </p>
            )}
            <div>
              <Button onClick={next} icon="arrow-right">
                {game.level + 1 >= game.levels.length ? t("torch.seeResult") : t("torch.nextLevel")}
              </Button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

/** Icône d'une relique (fichier SVG local du musée), colorée par masque CSS avec les variables du thème. */
function RelicIcon({ object }: { object: MuseumObject }) {
  return (
    <span
      className="gm-torch__icon"
      data-projection={object.isProjection ? "true" : undefined}
      style={{ "--gm-icon": `url("${object.imageSrc}")` } as CSSProperties}
      aria-hidden="true"
    />
  );
}

function Stars({ n, label, animate = false }: { n: number; label: string; animate?: boolean }) {
  return (
    <span className="gm-torch__stars" role="img" aria-label={label} data-animate={animate ? "true" : undefined}>
      {[0, 1, 2].map((i) => (
        <svg
          key={i}
          className="gm-torch__star"
          data-on={i < n ? "true" : undefined}
          style={{ animationDelay: `${300 + i * 250}ms` }}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
        </svg>
      ))}
    </span>
  );
}
