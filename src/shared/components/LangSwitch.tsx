import { useEffect, useState } from "react";
import type { LanguageService } from "../contracts";
import { Icon } from "./Icon";
import "./components.css";

const messages = {
  fr: { switch: "English", switchLabel: "Passer en anglais" },
  en: { switch: "Français", switchLabel: "Switch to French" },
};

const registered = new WeakSet<LanguageService>();

/**
 * Bascule FR/EN (DESIGN §7). Change la langue avec la raison « user » ;
 * LanguageService met à jour <html lang> et sauvegarde le choix.
 */
export function LangSwitch({ language }: { language: LanguageService }) {
  if (!registered.has(language)) {
    language.registerMessages("ui.lang", messages);
    registered.add(language);
  }
  const [lang, setLang] = useState(language.getLang());
  useEffect(() => {
    const unsubscribe = language.subscribe(setLang);
    setLang(language.getLang()); // relire après l'abonnement : rien de perdu entre les deux (HA-16)
    return unsubscribe;
  }, [language]);

  return (
    <button
      type="button"
      className="ui-btn ui-btn--secondary ui-lang"
      aria-label={language.t("ui.lang.switchLabel")}
      onClick={() => void language.setLang(lang === "fr" ? "en" : "fr", "user")}
    >
      <Icon name="globe" />
      {/* Sur très petit écran, seul le globe reste visible ; aria-label garde le nom complet. */}
      <span className="ui-lang__text">{language.t("ui.lang.switch")}</span>
    </button>
  );
}
