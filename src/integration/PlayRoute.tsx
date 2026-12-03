import { useEffect, useState } from "react";
import type { AppServices, ScoreEntry } from "../shared/contracts";
import { RIDDLE_COUNT, QUIZ_PER_LEVEL } from "../content/games";
import "./PlayRoute.css";

type Best = { hunt: number; quiz: ScoreEntry | null; duels: number; torch: number };

/** Meilleurs résultats enregistrés (StorageService), pour donner envie de rejouer. */
function useBest(services: AppServices): Best {
  const [best, setBest] = useState<Best>({ hunt: 0, quiz: null, duels: 0, torch: 0 });
  useEffect(() => {
    let alive = true;
    const { storage } = services;
    void Promise.all([
      storage.getProgress(),
      storage.getScores("quiz"),
      storage.getScores("duel"),
      storage.getScores("torch"),
    ]).then(([p, scores, duel, torch]) => {
      if (!alive) return;
      const quiz = scores.reduce<ScoreEntry | null>((a, s) => (!a || s.score > a.score ? s : a), null);
      setBest({
        hunt: p.solvedRiddles.length,
        quiz,
        // Un duel enregistre une ligne par joueur.
        duels: Math.floor(duel.length / 2),
        torch: torch.reduce((m, s) => Math.max(m, s.score), 0),
      });
    });
    return () => {
      alive = false;
    };
  }, [services]);
  return best;
}

/**
 * #/play — « Pause en famille » (brief v2-6) : une porte en forme d'arche du tunnel par jeu.
 * HA-15 : 4 portes (chasse, quiz, duel et lampe torche de Meymate).
 * Point focal : la grande porte de la chasse. Au survol, la porte s'éclaire de l'intérieur.
 */
export function PlayRoute({ services }: { services: AppServices }) {
  const { t } = services.language;
  const best = useBest(services);

  return (
    <div className="play">
      <header className="play__head">
        <p className="play__eyebrow">{t("app.play.eyebrow")}</p>
        <h1 className="play__title">{t("app.play.title")}</h1>
        <p className="play__lead">{t("app.play.lead")}</p>
      </header>

      <div className="play__doors">
        <a className="arch arch--hunt" href="#/hunt">
          <span className="arch__light" aria-hidden="true" />
          <span className="arch__num" aria-hidden="true">
            01
          </span>
          <span className="arch__name">{t("app.play.hunt")}</span>
          <span className="arch__rule">{t("app.play.huntRule")}</span>
          <span className="arch__meta">
            {t("app.play.huntMeta", { n: RIDDLE_COUNT })}
            {best.hunt > 0 && <> · {t("app.play.huntBest", { n: best.hunt, total: RIDDLE_COUNT })}</>}
          </span>
          <span className="arch__go">{t("app.play.go")}</span>
        </a>

        <a className="arch arch--quiz" href="#/quiz">
          <span className="arch__light" aria-hidden="true" />
          <span className="arch__num" aria-hidden="true">
            02
          </span>
          <span className="arch__name">{t("app.play.quiz")}</span>
          <span className="arch__rule">{t("app.play.quizRule")}</span>
          <span className="arch__meta">
            {t("app.play.quizMeta", { n: QUIZ_PER_LEVEL })}
            {best.quiz && <> · {t("app.play.quizBest", { label: best.quiz.label, score: best.quiz.score })}</>}
          </span>
          <span className="arch__go">{t("app.play.go")}</span>
        </a>

        <a className="arch arch--duel" href="#/duel">
          <span className="arch__light" aria-hidden="true" />
          <span className="arch__num" aria-hidden="true">
            03
          </span>
          <span className="arch__name">{t("app.play.duel")}</span>
          <span className="arch__rule">{t("app.play.duelRule")}</span>
          <span className="arch__meta">
            {t("app.play.duelMeta")}
            {best.duels > 0 && <> · {t("app.play.duelBest", { n: best.duels })}</>}
          </span>
          <span className="arch__go">{t("app.play.go")}</span>
        </a>

        <a className="arch arch--torch" href="#/torch">
          <span className="arch__light" aria-hidden="true" />
          <span className="arch__num" aria-hidden="true">
            04
          </span>
          <span className="arch__name">{t("app.play.torch")}</span>
          <span className="arch__rule">{t("app.play.torchRule")}</span>
          <span className="arch__meta">
            {t("app.play.torchMeta")}
            {best.torch > 0 && <> · {t("app.play.torchBest", { n: best.torch })}</>}
          </span>
          <span className="arch__go">{t("app.play.go")}</span>
        </a>
      </div>

      <p className="play__note">{t("app.play.offline")}</p>
    </div>
  );
}
