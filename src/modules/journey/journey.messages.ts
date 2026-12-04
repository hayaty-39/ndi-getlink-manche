import type { LanguageService } from "../../shared/contracts";

/** Textes du module journey (clés préfixées « journey. » par registerMessages). */
export const journeyMessages = {
  fr: {
    "eyebrow": "Mission sous la Manche",
    "title": "La traversée",
    "lead": "Sous la mer, Internet s'éteint. Ce n'est pas une panne : c'est un voyage dans le temps, de 2006 à 2046.",
    "start": "Ouvrir le portail",
    "exit": "Retour au musée",
    "stop": "Terminer la traversée",
    "restart": "Recommencer",
    "completed": "Traversée terminée. Le musée reste ouvert, avec ou sans réseau.",

    "offline.idle": "Mode hors ligne : vérification en attente",
    "offline.preparing": "Préparation du mode hors ligne…",
    "offline.ready": "Prêt pour le hors ligne",
    "offline.error": "Mode hors ligne non vérifié",

    "net.label": "État de la connexion",
    "net.online": "En ligne",
    "net.degraded": "Connexion faible : tout reste disponible",
    "net.offline": "Hors ligne : tout reste disponible",

    "state.idle": "Avant le départ",
    "state.preparing": "Préparation",
    "state.boarding": "Embarquement",
    "state.tunnel": "Dans le tunnel",
    "state.returning": "Retour vers la France",
    "state.completed": "Arrivée",

    "step": "Étape {current} sur {total}",
    "elapsed": "Temps écoulé : {elapsed} sur {total}",
    "progress": "Progression de la traversée",
    "map.france": "Coquelles (Calais)",
    "map.uk": "Folkestone",
    "map.sea": "La Manche",
    "lastEvent": "Dernier événement : {event}",

    "event.ROUGH_SEA": "Remous",
    "event.TUNNEL_ENTRY": "Entrée dans le tunnel",
    "event.UK_CONTROL": "Contrôle britannique",
    "event.FRANCE_RETURN": "Retour côté français",
    "event.FAMILY_BREAK": "Pause en famille",

    "change.ROUGH_SEA": "La mer s'agite : l'écran tremble un instant.",
    "change.ROUGH_SEA.reduced": "La mer s'agite. Le tremblement est désactivé (mouvement réduit).",
    "change.TUNNEL_ENTRY": "Sous la mer, le réseau peut couper. Le musée passe en mode sombre ; tout reste disponible.",
    "change.UK_CONTROL": "L'interface passe en anglais.",
    "change.FRANCE_RETURN": "La lumière revient, l'interface repasse en français.",
    "change.FAMILY_BREAK": "Une activité à faire ensemble : chasse au trésor ou quiz famille.",
    "ann.close": "Fermer l'annonce",
    "ann.play": "Choisir un jeu",
    "board.uk": "CONTRÔLE BRITANNIQUE",
    "board.fr": "RETOUR EN FRANCE",
    "demo.toggle": "Panneau démo",
    "demo.close": "Fermer le panneau démo",
    "demo.title": "Déclencher un événement",
    "stamp.title": "UK BORDER CONTROL",
    "stamp.sub": "Passage en anglais",
    "break.title": "Pause en famille",
    "break.text": "Le train file sous la mer. Une activité ensemble, même sans réseau ?",
    "break.treasure": "Chasse au trésor",
    "break.quiz": "Quiz en famille",
    "break.later": "Plus tard",
    "lang.switch": "EN",
    "lang.label": "Passer en anglais",
  },
  en: {
    "eyebrow": "Mission under the Channel",
    "title": "The crossing",
    "lead": "Under the sea, the Internet fades out. It is not a failure: it is a journey through time, from 2006 to 2046.",
    "start": "Open the portal",
    "exit": "Back to the museum",
    "stop": "End the crossing",
    "restart": "Start again",
    "completed": "Crossing complete. The museum stays open, with or without a network.",

    "offline.idle": "Offline mode: check pending",
    "offline.preparing": "Preparing offline mode…",
    "offline.ready": "Ready for offline",
    "offline.error": "Offline mode not verified",

    "net.label": "Connection status",
    "net.online": "Online",
    "net.degraded": "Weak connection: everything stays available",
    "net.offline": "Offline: everything stays available",

    "state.idle": "Before departure",
    "state.preparing": "Getting ready",
    "state.boarding": "Boarding",
    "state.tunnel": "In the tunnel",
    "state.returning": "Heading back to France",
    "state.completed": "Arrival",

    "step": "Step {current} of {total}",
    "elapsed": "Elapsed time: {elapsed} of {total}",
    "progress": "Crossing progress",
    "map.france": "Coquelles (Calais)",
    "map.uk": "Folkestone",
    "map.sea": "The Channel",
    "lastEvent": "Last event: {event}",

    "event.ROUGH_SEA": "Rough sea",
    "event.TUNNEL_ENTRY": "Tunnel entry",
    "event.UK_CONTROL": "UK border control",
    "event.FRANCE_RETURN": "Back on the French side",
    "event.FAMILY_BREAK": "Family break",

    "change.ROUGH_SEA": "The sea is choppy: the screen shakes for a moment.",
    "change.ROUGH_SEA.reduced": "The sea is choppy. Shaking is turned off (reduced motion).",
    "change.TUNNEL_ENTRY": "Under the sea, the network may drop. The museum switches to dark mode; everything stays available.",
    "change.UK_CONTROL": "The interface switches to English.",
    "change.FRANCE_RETURN": "The light comes back, the interface switches back to French.",
    "change.FAMILY_BREAK": "An activity to do together: treasure hunt or family quiz.",
    "ann.close": "Close the announcement",
    "ann.play": "Pick a game",
    "board.uk": "UK BORDER CONTROL",
    "board.fr": "BACK TO FRANCE",
    "demo.toggle": "Demo panel",
    "demo.close": "Close the demo panel",
    "demo.title": "Trigger an event",
    "stamp.title": "UK BORDER CONTROL",
    "stamp.sub": "Switching to English",
    "break.title": "Family break",
    "break.text": "The train is speeding under the sea. Fancy an activity together, even with no network?",
    "break.treasure": "Treasure hunt",
    "break.quiz": "Family quiz",
    "break.later": "Later",
    "lang.switch": "FR",
    "lang.label": "Switch to French",
  },
} satisfies { fr: Record<string, string>; en: Record<string, string> };

const registered = new WeakSet<LanguageService>();

/** Enregistre les textes du module une seule fois par LanguageService. */
export function ensureJourneyMessages(language: LanguageService): void {
  if (registered.has(language)) return;
  language.registerMessages("journey", journeyMessages);
  registered.add(language);
}
