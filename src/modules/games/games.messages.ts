import type { LanguageService } from "../../shared/contracts";

/** Textes du module games (clés préfixées « games. » par registerMessages). */
export const gamesMessages = {
  fr: {
    "back": "Retour au musée",
    "loading": "Chargement de ta partie…",
    "saveError": "Sauvegarde impossible pour l'instant : ta partie continue, mais elle pourrait ne pas être gardée.",

    "hunt.eyebrow": "Chasse au trésor",
    "hunt.title": "Rallume les cinq reliques",
    "hunt.lead": "Cinq énigmes, de 2006 à 2022. Chaque bonne réponse rallume une relique. Les indices aident, mais coûtent 20 points.",
    "hunt.progressLabel": "Progression de la chasse",
    "hunt.node": "Énigme {n} : {state}",
    "hunt.node.solved": "résolue",
    "hunt.node.current": "en cours",
    "hunt.node.locked": "à venir",
    "hunt.riddleOf": "Énigme {n} sur {total}",
    "hunt.points": "points possibles",
    "hunt.choicesLabel": "Réponses possibles",
    "hunt.hint": "Dévoiler un indice (−20 points)",
    "hunt.noMoreHints": "Plus d'indice : à toi de jouer",
    "hunt.hintsTitle": "Indices",
    "hunt.hintN": "Indice {n}",
    "hunt.wrong": "Pas tout à fait… Cette réponse n'est pas la bonne, essaie encore.",
    "hunt.correct": "Bonne réponse : {answer}",
    "hunt.earned": "+{points} points",
    "hunt.badgeEarned": "Badge gagné : {badge}",
    "hunt.source": "Source",
    "hunt.next": "Énigme suivante",
    "hunt.openPortal": "Ouvrir le portail",
    "hunt.total": "points au total",
    "hunt.finalEyebrow": "Mission accomplie",
    "hunt.finalTitle": "Les cinq reliques brillent",
    "hunt.finalLead": "Le portail s'est ouvert et t'a confié son objet secret.",
    "hunt.badgesTitle": "Tes badges",
    "hunt.secretTitle": "Objet secret",
    "hunt.projection": "Projection fictive",
    "hunt.restart": "Recommencer la chasse",
    "hunt.scoreLabel": "Chasse au trésor",
  },
  en: {
    "back": "Back to the museum",
    "loading": "Loading your game…",
    "saveError": "Saving is not possible right now: your game goes on, but it may not be kept.",

    "hunt.eyebrow": "Treasure hunt",
    "hunt.title": "Relight the five relics",
    "hunt.lead": "Five riddles, from 2006 to 2022. Each right answer relights a relic. Hints help, but cost 20 points.",
    "hunt.progressLabel": "Hunt progress",
    "hunt.node": "Riddle {n}: {state}",
    "hunt.node.solved": "solved",
    "hunt.node.current": "in progress",
    "hunt.node.locked": "coming up",
    "hunt.riddleOf": "Riddle {n} of {total}",
    "hunt.points": "points available",
    "hunt.choicesLabel": "Possible answers",
    "hunt.hint": "Reveal a hint (−20 points)",
    "hunt.noMoreHints": "No more hints: over to you",
    "hunt.hintsTitle": "Hints",
    "hunt.hintN": "Hint {n}",
    "hunt.wrong": "Not quite… That is not the right answer, try again.",
    "hunt.correct": "Right answer: {answer}",
    "hunt.earned": "+{points} points",
    "hunt.badgeEarned": "Badge earned: {badge}",
    "hunt.source": "Source",
    "hunt.next": "Next riddle",
    "hunt.openPortal": "Open the portal",
    "hunt.total": "points in total",
    "hunt.finalEyebrow": "Mission complete",
    "hunt.finalTitle": "The five relics are shining",
    "hunt.finalLead": "The portal has opened and given you its secret object.",
    "hunt.badgesTitle": "Your badges",
    "hunt.secretTitle": "Secret object",
    "hunt.projection": "Fictional projection",
    "hunt.restart": "Restart the hunt",
    "hunt.scoreLabel": "Treasure hunt",
  },
} satisfies { fr: Record<string, string>; en: Record<string, string> };

const registered = new WeakSet<LanguageService>();

/** Enregistre les textes une seule fois par LanguageService. */
export function ensureGamesMessages(language: LanguageService): void {
  if (registered.has(language)) return;
  language.registerMessages("games", gamesMessages);
  registered.add(language);
}
