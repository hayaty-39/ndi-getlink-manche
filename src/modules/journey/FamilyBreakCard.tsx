import { useEffect, useRef } from "react";
import { JourneyIcon } from "./JourneyIcon";

/**
 * FAMILY_BREAK : carte chaude « lanterne » qui propose une activité hors ligne.
 * Le choix appelle onOpenActivity("treasure" | "quiz") (prop fournie par l'intégration).
 * Le focus va sur le titre à l'ouverture.
 */
export function FamilyBreakCard({
  t,
  onChoose,
  onClose,
}: {
  t: (key: string) => string;
  onChoose(type: "treasure" | "quiz"): void;
  onClose(): void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <section className="jr-break" aria-labelledby="jr-break-title">
      <div className="jr-break__head">
        <JourneyIcon name="FAMILY_BREAK" className="jr-break__icon" />
        <h2 id="jr-break-title" className="jr-break__title" ref={titleRef} tabIndex={-1}>
          {t("journey.break.title")}
        </h2>
      </div>
      <p className="jr-break__text">{t("journey.break.text")}</p>
      <div className="jr__actions">
        <button type="button" className="jr-btn jr-btn--primary" onClick={() => onChoose("treasure")}>
          {t("journey.break.treasure")}
        </button>
        {/* Un seul bouton doré par écran (DESIGN §8) : le quiz est en contour. */}
        <button type="button" className="jr-btn jr-btn--ghost" onClick={() => onChoose("quiz")}>
          {t("journey.break.quiz")}
        </button>
        <button type="button" className="jr-btn jr-btn--ghost" onClick={onClose}>
          {t("journey.break.later")}
        </button>
      </div>
    </section>
  );
}
