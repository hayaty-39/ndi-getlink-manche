# PRD — TIME PORTAL 2046

**Défi : Mission sous la Manche × Musée des réussites de l'Humanité**
Version 2.0 · Type : PWA (React + Vite + TypeScript) · Équipe : Khadije, Meymate, Hayaty

> En cas de conflit : `docs/CHALLENGE.md` > ce PRD > les autres documents.

## 1. Vision

Le musée principal a un bouton **« Vivre la traversée »**. Le visiteur entre dans une traversée immersive sous la Manche. Quand Internet disparaît, ce n'est pas une panne : c'est un **voyage dans le temps** (2006 → 2046). Il explore un musée numérique, résout une chasse au trésor, joue en famille, **sans Internet**.

> Principe directeur : la traversée ne doit jamais interrompre l'expérience. Elle devient l'expérience.

**Règle d'or : une petite version 100 % fonctionnelle hors ligne vaut mieux qu'une grande version à moitié cassée.**
**Test décisif devant le jury : on coupe vraiment Internet et tout le parcours continue de marcher.**

## 2. Exigences du défi

Cinq événements officiels, déclenchables **automatiquement** pendant la traversée ET **manuellement** (panneau démo) :

| # | Événement | Comportement |
|---|---|---|
| 1 | `ROUGH_SEA` (remous) | L'écran tremble légèrement |
| 2 | `TUNNEL_ENTRY` (entrée dans le tunnel) | Mode sombre |
| 3 | `UK_CONTROL` (contrôle britannique) | Passage automatique en anglais |
| 4 | `FRANCE_RETURN` (retour côté français) | Retour automatique au français |
| 5 | `FAMILY_BREAK` (pause en famille) | Proposition d'une activité hors ligne |

Aussi : 100 % hors ligne, installable (PWA), FR/EN, accessible, responsive.

## 3. Utilisateurs

Visiteur du musée · Famille · Explorateur (énigmes, badges) · Visiteur sans connexion (ne perd pas sa progression).

## 4. Parcours

1. Le visiteur arrive sur le musée principal et voit « Vivre la traversée ».
2. Écran de présentation immersif ; l'app vérifie que les ressources sont prêtes hors ligne (`OfflineService`).
3. Il démarre : la traversée déroule les 5 événements.
4. Il explore le musée, la chasse au trésor, le quiz, le Living Museum, sans réseau.
5. Sa progression est sauvegardée localement.
6. À la sortie, l'expérience normale revient ; la file de synchronisation est envoyée dès que le réseau est de retour.

## 5. Contenu et modules

| Module | Propriétaire | Contenu |
|---|---|---|
| **Musée** (`modules/museum`) | Hayaty | 3 salles (inventions, découvertes, innovations) × 4 objets = 12 fiches. Frise 2006–2046 filtrable par catégorie. Navigation, dernière position conservée. Tout élément après 2026 : projection fictive étiquetée. |
| **Traversée** (`modules/journey`) | Khadije | Écran de départ, portail animé, barre de progression, temps écoulé, étape actuelle, 5 événements, panneau démo, indicateur de connexion. |
| **Living Museum** (`modules/living`) | Khadije | 3 objets interactifs en SVG/CSS (rotation/animation au clic, détails). **Pas de 3D.** |
| **Hors ligne** (`modules/offline`, `api/`) | Meymate | Service Worker, cache, IndexedDB, détection réseau, file de sync rejouée vers un vrai `api/sync` idempotent. |
| **Jeux** (`modules/games`) | Meymate (repris d'Oumar) | Chasse au trésor : 5 énigmes × 3 indices (100 pts de base, −20 par indice, minimum 20), badges, objet secret final. Quiz famille : 18 questions (6 facile, 6 moyen, 6 difficile), FR/EN, chrono 20 s, 2 équipes sur un seul appareil. |
| **Intégration** (`app`, `shared`, `integration`) | Hayaty | Squelette, contrats, mocks, i18n, routeur, accueil, lanceur de traversée, câblage final. |

## 6. Priorités

**P0 (indispensable, testé hors ligne avant tout le reste)** : intégration au musée · traversée + 5 événements (auto + manuel) · PWA installable + préchargement · sauvegarde locale · FR/EN · 3 salles consultables.
**P1 (différenciation)** : chasse au trésor complète · quiz famille et 2 équipes · Living Museum · frise · synchronisation après reconnexion.
**P2 (bonus)** : animations avancées, expositions supplémentaires, récompenses avancées.
**On ne commence jamais P2 avant que P0 soit terminé et testé hors ligne.**

## 7. Design

Musée futuriste 2046 : **bleu profond** (principal), **doré** (découvertes, récompenses), **blanc** (textes importants), mode sombre pendant le tunnel. Grandes zones tactiles, cartes modernes, animations légères, aucun écran surchargé. Contrastes accessibles (≥ 4,5:1), `prefers-reduced-motion` respecté.
L'utilisateur doit toujours savoir où il est ; les messages réseau sont clairs (« Hors ligne : tout reste disponible »).

## 8. Exigences hors ligne

1. Installable (manifest + Service Worker).
2. Ressources essentielles précachées (JS, CSS, images, polices, contenu musée et jeux).
3. Musée et jeux utilisables sans réseau, y compris après actualisation.
4. Progression et langue conservées après actualisation.
5. Reconnexion sans perte de données ni doublon.
6. Erreurs réseau gérées proprement (jamais d'écran blanc).
7. **Aucun appel réseau ni ressource externe** dans le parcours.

## 9. Critères d'acceptation

| Critère | Attendu |
|---|---|
| Intégration | Accès depuis le musée via « Vivre la traversée » |
| Événements | Les 5 se déclenchent en auto et en manuel, bons effets |
| Langue | FR/EN complets, bascule auto (UK_CONTROL / FRANCE_RETURN) |
| Hors ligne | Parcours complet réel avec Internet coupé |
| Musée | 3 salles × 4 objets + frise |
| Chasse au trésor | 5 énigmes, indices, badges, objet secret |
| Quiz | 18 questions, chrono, 2 équipes |
| Living Museum | 3 objets interactifs |
| Sauvegarde | Progression conservée après refresh hors ligne |
| Sync | File rejouée vers `api/sync`, sans doublon, sans faux succès |
| Responsive/A11y | Mobile 360 px et ordinateur, clavier, contraste |

## 10. Hors périmètre

Multijoueur en ligne · comptes utilisateurs · 3D · Tailwind · Framer Motion · toute ressource externe dans le parcours.

## 11. Honnêteté

Ne jamais prétendre qu'une fonctionnalité hors ligne marche sans test réel. Ne jamais simuler une synchronisation réussie. Ne jamais inventer de fait historique ou scientifique : chaque fiche a une `source`, tout futur est une **projection étiquetée**.

## 12. Version 2 « extraordinaire » (03/12/2026)

La version 1 (P0 et P1) est terminée et testée hors ligne : la version 2 est autorisée (CLAUDE.md §8.4). Elle vise directement les 6 critères du défi (`docs/CHALLENGE.md`). Tâches détaillées et répartition : `docs/TASKS.md` §7.

**Idée centrale : la coupure de réseau n'est pas un problème, c'est le moment magique.** Le visiteur le comprend en 3 secondes et le ressent à chaque clic.

| Fonctionnalité | Qui | Critères visés |
|---|---|---|
| ✅ Page d'entrée « le Wi-Fi devient tunnel » (on maintient : les barres meurent, les ondes deviennent les arches du tunnel) | Hayaty | Originalité, rapidité de compréhension |
| ✅ Spectacle de coupure réseau (« Le réseau s'éteint. Le portail s'allume. ») et retour du réseau qui suit la vraie file de sync | Hayaty | Hors ligne, clarté |
| ✅ Barre de traversée Folkestone → Calais sur toutes les pages ; navigation simplifiée ; pages Jeux et Carnet de voyage (tampons + sync visible) | Hayaty, Khadije (barre mobile) | Clarté, familles |
| Les 5 événements deviennent des scènes (eau qui monte, plongée dans le tunnel, tampon + tableau de gare FR→EN, lever de soleil, lanterne) | Khadije | Originalité, clarté, réaction aux événements |
| Design « tunnel de lumière » unifié + micro-interaction sur chaque bouton | Khadije | Originalité |
| Living Museum manipulable | Khadije | Intégration, familles |
| **Duel face à face** : deux joueurs, un téléphone posé à plat, premier qui tape la bonne réponse ; questions en anglais pendant le contrôle britannique (défi bilingue) | Meymate | Familles, originalité, bilingue |
| **Fête dans le tunnel** (remplace la Lampe torche, décision de Meymate du 04/12) : 3 mini-jeux à deux sur un téléphone : Mémoire du musée, Course sous la Manche, But dans le tunnel | Meymate | Familles, originalité |
| Sons générés (coupés par défaut) ; simulation de réseau honnête pour la démo ; mode dégradé qui reporte l'envoi | Meymate | Hors ligne / dégradé |
| Frise « machine à remonter le temps » ; musée qui s'éclaire ; mode jury de 3 minutes | Hayaty | Intégration, rapidité |

**Toujours valable** : zéro ressource externe, pas de 3D ni de bibliothèque d'animation (CSS/SVG uniquement), `prefers-reduced-motion`, contraste ≥ 4,5:1, FR/EN complets, projections après 2026 étiquetées, jamais de faux succès de sync. Une simulation de réseau est **toujours affichée comme simulation**.
