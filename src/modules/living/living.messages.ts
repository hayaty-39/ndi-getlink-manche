import type { LanguageService } from "../../shared/contracts";

/** Textes d'interface du module living (clés préfixées « living. »). Le contenu vient de src/content/museum.ts. */
export const livingMessages = {
  fr: {
    "eyebrow": "Living Museum",
    "title": "Les reliques vivantes",
    "lead": "Trois objets dorment sur leur socle. Faites-les tourner du doigt, puis restez appuyé pour les réveiller.",
    "tabs": "Choisir une relique",
    "wake": "Réveiller : {title}",
    "replay": "Rejouer l'animation",
    "hint": "Glissez pour faire tourner l'objet, restez appuyé dessus pour le réveiller.",
    "hintReduced": "Touchez l'objet pour le réveiller.",
    "wakeBtn": "Réveiller la relique",
    "keys": "Flèches gauche et droite : tourner l'objet. Entrée : le réveiller.",
    "source": "Source : {source}",
    "projection": "Projection fictive",
    "awake": "Relique réveillée : {title}",
  },
  en: {
    "eyebrow": "Living Museum",
    "title": "The living relics",
    "lead": "Three objects are asleep on their pedestals. Turn them with your finger, then press and hold to wake them up.",
    "tabs": "Choose a relic",
    "wake": "Wake up: {title}",
    "replay": "Replay the animation",
    "hint": "Drag to turn the object, press and hold it to wake it up.",
    "hintReduced": "Touch the object to wake it up.",
    "wakeBtn": "Wake the relic",
    "keys": "Left and right arrows: turn the object. Enter: wake it up.",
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
