/**
 * Bouton « Son » (ME-8) — brief validé par Meymate : un seul bouton, coupé par défaut ;
 * rien ne sonne avant ce clic ; l'activer joue le carillon du portail (confirmation immédiate).
 * Accessibilité : nom constant « Son » + aria-pressed ; l'état visible (« Son coupé / activé ») est doublé par l'icône.
 */
import { useSyncExternalStore } from "react";
import { ensureGamesMessages } from "./games.messages";
import type { GameServices } from "./sound/soundTypes";
import "./SoundToggle.css";

export interface SoundToggleProps {
  services: Pick<GameServices, "language" | "sound">;
}

const noop = () => () => undefined;
const off = () => false;

export function SoundToggle({ services }: SoundToggleProps) {
  const { language, sound } = services;
  ensureGamesMessages(language);
  useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const on = useSyncExternalStore(sound?.subscribe ?? noop, sound?.isEnabled ?? off, off);
  if (!sound) return null;
  const t = (key: string) => language.t(`games.${key}`);

  const toggle = () => {
    const next = !sound.isEnabled();
    sound.setEnabled(next);
    if (next) sound.play("portal");
  };

  return (
    <button type="button" className="gm-sound" aria-pressed={on} aria-label={t("sound.label")} onClick={toggle}>
      <svg className="gm-sound__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {on ? (
          <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
      <span className="gm-sound__text" aria-hidden="true">
        {on ? t("sound.on") : t("sound.off")}
      </span>
    </button>
  );
}
