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

    "timeline.eyebrow": "Le Fil du Temps",
    "timeline.title": "2006 → 2046",
    "timeline.lead": "Faites tourner le cadran : quarante ans de réussites défilent. Après 2026, les reliques deviennent des hologrammes : ce sont des projections.",
    "timeline.machine": "La machine à remonter le temps",
    "timeline.dial": "Cadran des années : flèches pour changer d'année",
    "timeline.dialHint": "Faites tourner le cadran",
    "timeline.also": "Aussi en {year}",
    "timeline.filterLabel": "Filtrer par catégorie",
    "timeline.filter.all": "Toutes",
    "timeline.filter.invention": "Inventions",
    "timeline.filter.discovery": "Découvertes",
    "timeline.filter.innovation": "Innovations",
    "timeline.yearsLabel": "Années de la frise",
    "timeline.prev": "Année précédente",
    "timeline.next": "Année suivante",
    "timeline.frontier": "Projection fictive",
    "timeline.selected": "Année {year} : {count} repère(s)",
    "timeline.empty": "Aucun repère dans cette catégorie.",
    "timeline.open": "Voir la fiche",
    "timeline.source": "Source : {source}",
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

    "timeline.eyebrow": "The Thread of Time",
    "timeline.title": "2006 → 2046",
    "timeline.lead": "Turn the dial: forty years of achievements roll by. After 2026, the relics turn into holograms: these are projections.",
    "timeline.machine": "The time machine",
    "timeline.dial": "Year dial: arrow keys to change year",
    "timeline.dialHint": "Turn the dial",
    "timeline.also": "Also in {year}",
    "timeline.filterLabel": "Filter by category",
    "timeline.filter.all": "All",
    "timeline.filter.invention": "Inventions",
    "timeline.filter.discovery": "Discoveries",
    "timeline.filter.innovation": "Innovations",
    "timeline.yearsLabel": "Timeline years",
    "timeline.prev": "Previous year",
    "timeline.next": "Next year",
    "timeline.frontier": "Fictional projection",
    "timeline.selected": "Year {year}: {count} milestone(s)",
    "timeline.empty": "No milestone in this category.",
    "timeline.open": "Open the record",
    "timeline.source": "Source: {source}",
  },
};

const registered = new WeakSet<LanguageService>();

/** Enregistre les textes du module une seule fois par LanguageService. */
export function ensureMuseumMessages(language: LanguageService): void {
  if (registered.has(language)) return;
  language.registerMessages("museum", museumMessages);
  registered.add(language);
}
