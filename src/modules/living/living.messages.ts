import type { LanguageService } from "../../shared/contracts";

/** Textes d'interface du module living (clés préfixées « living. »). Le contenu vient de src/content/museum.ts. */
export const livingMessages = {
  fr: {
    "eyebrow": "Living Museum",
    "title": "Les reliques vivantes",
    "lead": "Trois objets dorment sur leur socle. Touchez-en un pour le réveiller.",
    "tabs": "Choisir une relique",
    "wake": "Réveiller : {title}",
    "replay": "Rejouer l'animation",
    "hint": "Touchez l'objet pour le réveiller.",
    "source": "Source : {source}",
    "projection": "Projection fictive",
    "awake": "Relique réveillée : {title}",
  },
  en: {
    "eyebrow": "Living Museum",
    "title": "The living relics",
    "lead": "Three objects are asleep on their pedestals. Touch one to wake it up.",
    "tabs": "Choose a relic",
    "wake": "Wake up: {title}",
    "replay": "Replay the animation",
    "hint": "Touch the object to wake it up.",
    "source": "Source: {source}",
    "projection": "Fictional projection",
    "awake": "Relic awake: {title}",
  },
} satisfies { fr: Record<string, string>; en: Record<string, string> };

const registered = new WeakSet<LanguageService>();

export function ensureLivingMessages(language: LanguageService): void {
  if (registered.has(language)) return;
  language.registerMessages("living", livingMessages);
  registered.add(language);
}
