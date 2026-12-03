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

    "rooms.eyebrow": "Le musée",
    "rooms.title": "Trois salles, quarante ans",
    "rooms.lead": "Choisis une porte. Chaque salle garde quatre reliques, de 2006 à 2046.",
    "rooms.count": "{count} reliques",
    "rooms.seen": "{seen} sur {total} vues",
    "room.back": "Toutes les salles",
    "room.label": "Reliques de la salle {room}",
    "room.notFound": "Cette salle n'existe pas.",
    "object.back": "Retour à la salle {room}",
    "object.source": "Source",
    "object.projection": "Projection fictive",
    "object.projectionNote": "Cet objet n'existe pas : c'est une projection imaginée pour ce musée.",
    "object.seen": "Déjà vue",
    "object.close": "Fermer la fiche",
    "object.notFound": "Cette relique n'existe pas.",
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

    "rooms.eyebrow": "The museum",
    "rooms.title": "Three rooms, forty years",
    "rooms.lead": "Choose a door. Each room keeps four relics, from 2006 to 2046.",
    "rooms.count": "{count} relics",
    "rooms.seen": "{seen} of {total} seen",
    "room.back": "All rooms",
    "room.label": "Relics of the {room} room",
    "room.notFound": "This room does not exist.",
    "object.back": "Back to the {room} room",
    "object.source": "Source",
    "object.projection": "Fictional projection",
    "object.projectionNote": "This object does not exist: it is a projection imagined for this museum.",
    "object.seen": "Already seen",
    "object.close": "Close the record",
    "object.notFound": "This relic does not exist.",
  },
};

const registered = new WeakSet<LanguageService>();

/** Enregistre les textes du module une seule fois par LanguageService. */
export function ensureMuseumMessages(language: LanguageService): void {
  if (registered.has(language)) return;
  language.registerMessages("museum", museumMessages);
  registered.add(language);
}
