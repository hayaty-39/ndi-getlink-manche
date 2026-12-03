import type { LanguageService } from "../../shared/contracts";

/** Textes du module museum (clés préfixées « museum. » par registerMessages). */
export const museumMessages = {
  fr: {
    "home.eyebrow": "Musée des réussites de l'Humanité",
    "home.title": "Le musée de 2006 à 2046",
    "home.lead":
      "Trois salles, quarante ans d'inventions, de découvertes et d'innovations. Et un portail pour les traverser sous la Manche, même sans Internet.",
    "home.rooms": "Les salles",
    "home.roomsLabel": "Salles du musée",
    "home.allRooms": "Toutes les salles",
    "home.timeline": "La frise 2006–2046",
    "launcher.cta": "Vivre la traversée",
    "launcher.hint": "Mission sous la Manche · fonctionne hors ligne",
  },
  en: {
    "home.eyebrow": "Museum of Humanity's achievements",
    "home.title": "The museum from 2006 to 2046",
    "home.lead":
      "Three rooms, forty years of inventions, discoveries and innovations. And a portal to cross them under the Channel, even without Internet.",
    "home.rooms": "The rooms",
    "home.roomsLabel": "Museum rooms",
    "home.allRooms": "All rooms",
    "home.timeline": "The 2006–2046 timeline",
    "launcher.cta": "Experience the crossing",
    "launcher.hint": "Mission under the Channel · works offline",
  },
};

const registered = new WeakSet<LanguageService>();

/** Enregistre les textes du module une seule fois par LanguageService. */
export function ensureMuseumMessages(language: LanguageService): void {
  if (registered.has(language)) return;
  language.registerMessages("museum", museumMessages);
  registered.add(language);
}
