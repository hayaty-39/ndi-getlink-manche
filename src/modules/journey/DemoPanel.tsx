import { useEffect, useRef, useState } from "react";
import type { JourneyEventType } from "../../shared/contracts";
import { JourneyIcon } from "./JourneyIcon";
import { JOURNEY_TIMELINE } from "./journeyTimeline";

/**
 * Panneau démo (KH-3) : un bouton discret ouvre un tiroir de 5 boutons, un par événement.
 * Chaque bouton appelle trigger() ; n'importe quel ordre, répétable. Échap referme le tiroir.
 */
export function DemoPanel({
  t,
  onTrigger,
}: {
  t: (key: string, vars?: Record<string, string | number>) => string;
  onTrigger(type: JourneyEventType): void;
}) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) drawerRef.current?.querySelector("button")?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  return (
    <div className="jr-demo" data-open={open ? "true" : "false"}>
      {open && (
        <div
          ref={drawerRef}
          id="jr-demo-drawer"
          className="jr-demo__drawer"
          role="group"
          aria-labelledby="jr-demo-title"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <p id="jr-demo-title" className="jr-demo__title">
            {t("journey.demo.title")}
          </p>
          <ul className="jr-demo__list">
            {JOURNEY_TIMELINE.map((step) => (
              <li key={step.type}>
                <button
                  type="button"
                  className="jr-demo__event"
                  onClick={() => {
                    // FAMILY_BREAK ouvre une carte qui prend le focus : on range le tiroir pour ne pas la masquer.
                    if (step.type === "FAMILY_BREAK") setOpen(false);
                    onTrigger(step.type);
                  }}
                >
                  <JourneyIcon name={step.type} />
                  <span>{t(`journey.event.${step.type}`)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        ref={toggleRef}
        type="button"
        className="jr-btn jr-btn--ghost jr-demo__toggle"
        aria-expanded={open}
        aria-controls="jr-demo-drawer"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <JourneyIcon name="demo" className="jr-btn__icon" />
        {open ? t("journey.demo.close") : t("journey.demo.toggle")}
      </button>
    </div>
  );
}
