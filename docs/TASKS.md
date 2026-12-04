# TASKS — Planning, dépendances et prompts

> Lis d'abord `CLAUDE.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md` et `docs/DESIGN.md`. H0 = début de la Nuit de l'Info.
>
> **Version 1 (§1 à §6) : terminée et fusionnée. La version 2 « extraordinaire » est au §7 : c'est là qu'on travaille maintenant.**

## 1. Vue d'ensemble

| Heure | Étape | Qui |
|---|---|---|
| H0 → H0:45 | Squelette **M-0** (Vite, contrats, mocks, i18n, routeur) | **Hayaty seule** |
| H0 → H0:45 | Contenu : textes, questions, énigmes, icônes (dans un fichier texte, pas dans le dépôt) | Khadije, Meymate, Oumar |
| **H0:45** | **Gate 0** : M-0 poussé sur `master`. Tout le monde : `git pull`, crée sa branche | Tous |
| H0:45 → H5 | Développement P0 en parallèle (avec les mocks) | Tous |
| **H2** | PR des composants partagés (HA-2b) fusionnée : `git pull` pour les utiliser | Hayaty, puis tous |
| **H5** | **Intégration 1** + premier vrai test hors ligne (`build && preview`) | Hayaty + Meymate |
| H5 → fin − 3 h | P1, intégration toutes les 2 h | Tous |
| **fin − 3 h** | **GEL des fonctionnalités** | Tous |
| 3 dernières heures | Tests T-01 à T-15, polish, répétition de la démo | Tous |

**Une seule vraie attente : Gate 0.** Après, chacun travaille avec les mocks de `src/shared/mocks/`.

## 2. Qui attend quoi

| Tâche | Dépend de | Comment savoir que c'est prêt |
|---|---|---|
| Toute tâche de module | Gate 0 | `master` contient `src/shared/contracts/` et `npm run build` passe |
| HA-5 (câblage réel) | PR de Meymate (ME-1 à ME-4) fusionnée | Hayaty fusionne la PR, puis `git pull` |
| HA-6 (intégration traversée) | PR de Khadije (KH-1 à KH-3) fusionnée | idem |
| HA-7 (intégration jeux) | PR de Meymate pour les jeux (OU-3, OU-4) fusionnée | idem |
| ME-5 (sync réelle) | Endpoint `api/sync` déployé sur Vercel (HTTPS) | URL de prévisualisation Vercel qui répond à `/api/health` |
| Utiliser les composants partagés | HA-2b fusionnée | Hayaty fusionne, puis `git pull` (en attendant : variables de `tokens.css` + composants propres au module) |

Règle : **on attend une PR fusionnée dans `master`, jamais une branche d'un autre.**

## 3. M-0 — Squelette (Hayaty, Gate 0)

**Livrables** : projet Vite + React 18 + TS strict (Next.js et `AGENTS.md` supprimés), `docs/`, `CLAUDE.md`, `README.md` et `.git` conservés, `pull_request_template.md` déplacé dans `.github/`, scripts `typecheck`/`build`/`test`, `tokens.css` et polices selon `docs/DESIGN.md`, `woff2` dans `globPatterns` Workbox, contrats `src/shared/contracts/*` (ARCHITECTURE §3), mocks `src/shared/mocks/*`, `LanguageService` réel FR/EN, routeur par hash avec les routes d'ARCHITECTURE §5 (écrans vides), `createAppServices` avec mocks, `vite-plugin-pwa` configuré, Vitest installé, `npm run build` et `npm test` passent.

**Prompt à donner à Claude Code (en mode plan d'abord)** :

```
Je suis Hayaty. Lis CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md et docs/DESIGN.md.
Le dépôt a été initialisé avec Next.js par erreur. Exécute la tâche M-0 :

1. Passe en mode plan et montre-moi la liste exacte des fichiers/dossiers que tu vas supprimer (tout le code Next.js ET AGENTS.md, généré par Next.js). Conserve uniquement docs/, CLAUDE.md, README.md, pull_request_template.md et .git. Attends mon accord avant de supprimer.
2. Crée un projet Vite + React 18 + TypeScript strict à la racine (sans Tailwind, sans Framer Motion). Scripts npm : dev, build (tsc --noEmit && vite build), preview, typecheck (tsc --noEmit), test (vitest run).
3. Crée .github/ et déplace-y pull_request_template.md sans changer son contenu.
4. Installe seulement : react, react-dom, vite, @vitejs/plugin-react, typescript, vite-plugin-pwa, idb, vitest, @fontsource/unbounded, @fontsource/instrument-serif, @fontsource/instrument-sans. Demande-moi avant chaque npm install.
5. Crée l'arborescence de docs/ARCHITECTURE.md §2 avec des dossiers vides (.gitkeep) pour les modules des autres.
6. Écris les contrats de src/shared/contracts/ EXACTEMENT comme dans docs/ARCHITECTURE.md §3 (un fichier par domaine + index.ts).
7. Écris des mocks en mémoire pour StorageService, NetworkService, SyncService, OfflineService et un JourneyController factice dans src/shared/mocks/.
8. Implémente LanguageService réel (FR/EN, registerMessages, t(), met à jour <html lang>) dans src/shared/i18n/.
9. Crée le routeur par hash (routes d'ARCHITECTURE §5), src/app/App.tsx avec écrans vides, et src/integration/createAppServices.ts branché sur les mocks.
10. Design : crée src/shared/styles/tokens.css EXACTEMENT comme docs/DESIGN.md §3 (thème par défaut + [data-theme="dark"]) et importe les polices @fontsource dans src/main.tsx comme au §4 de DESIGN.md. N'utilise aucune police ni ressource externe.
11. Configure vite-plugin-pwa : precache, navigateFallback index.html, /api/* en NetworkOnly, manifest de base, et dans vite.config.ts workbox.globPatterns = ['**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff2,json,ico,webmanifest}'] (par défaut vite-plugin-pwa ne précache pas woff2).
12. Ajoute des tests Vitest pour LanguageService.
13. Lance npm run typecheck, npm run build et npm test, montre les résultats. Ne lance PAS git commit ni git push : montre-moi git status et attends mon accord.
Termine avec le rapport de fin de tâche de CLAUDE.md §11.
```

**Checklist Gate 0 (Hayaty vérifie avant de pousser)** : `npm run typecheck`, `npm run build` et `npm test` OK · `AGENTS.md` absent · `git status` ne montre aucun reste de Next.js · contrats = ARCHITECTURE §3 · branche de sauvegarde `backup-nextjs` poussée avant la suppression.
Puis message à l'équipe : « Gate 0 prêt : `git pull`, crée `feature/ton-prénom`. »

## 4. Tâches par membre

Priorité : **P0** avant **P1**. Pas de P2 avant que P0 soit testé hors ligne.

### Khadije — `src/modules/journey/`, `src/modules/living/`

| ID | P | Tâche | Prêt quand |
|---|---|---|---|
| KH-1 | P0 | `createJourneyController` : machine d'états (`idle → preparing → boarding → tunnel → returning → completed`), horloge, séquence automatique des 5 événements, `trigger()` manuel | Tests Vitest de la séquence et de `trigger()` |
| KH-2 | P0 | `JourneyExperience` : écran de départ, portail animé, barre de progression, temps écoulé, étape, indicateur de connexion | Fonctionne avec les mocks |
| KH-3 | P0 | Les 5 effets (ARCHITECTURE §3.2) + panneau démo (5 boutons) ; tremblement désactivé si `prefers-reduced-motion` | Les 5 événements marchent en auto et en manuel |
| KH-4 | P1 | `LivingMuseum` : 3 objets interactifs SVG/CSS | Les 3 objets réagissent au clic |
| KH-5 | P1 | Responsive, accessibilité, polish | Tests T-07, T-08, T-12 |

Prompt :
```
Je suis Khadije. Lis CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/TASKS.md et docs/DESIGN.md.
Mon périmètre : mes modules src/modules/journey/ et src/modules/living/, et pour le design j'ai accès à TOUS les fichiers du dépôt (CLAUDE.md §3). Quand je restyle le module d'un autre, je garde son fonctionnement (contrats, StorageService, hors ligne, textes via language.t()) et je le signale dans ma PR.
Commence la tâche KH-1 en utilisant uniquement les contrats de src/shared/contracts/ et les mocks de src/shared/mocks/. Si un contrat manque, dis-moi quoi demander à Hayaty. Pour chaque écran, écris d'abord le brief d'écran en 3 phrases (docs/DESIGN.md §10) et attends mon accord. Termine par le rapport de CLAUDE.md §11.
```

### Meymate — `src/modules/offline/`, `api/`, `public/icons/`

| ID | P | Tâche | Prêt quand |
|---|---|---|---|
| ME-1 | P0 | `StorageService` réel sur IndexedDB (`idb`), stores d'ARCHITECTURE §6.2 | Tests Vitest (fake-indexeddb si Hayaty l'ajoute) ; données conservées après refresh |
| ME-2 | P0 | `NetworkService` réel (onLine + `probe()` + écoute) et `api/health.ts` | Passe offline/online en vrai |
| ME-3 | P0 | `OfflineService` + icônes PWA (192, 512, maskable) + config Workbox à donner à Hayaty | Statut `ready` seulement après vérification réelle ; T-03, T-04, T-05 |
| ME-4 | P0 | `createOfflineServices(language)` + `index.ts` | Remplaçable aux mocks sans changer les contrats |
| ME-5 | P1 | `SyncService` + `api/sync.ts` idempotent, file rejouée, backoff, gestion d'erreurs ; trancher D-1 | Tests Vitest (pas de doublon, file conservée en cas d'échec) ; T-14 |

Prompt :
```
Je suis Meymate. Lis CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/TASKS.md et docs/DESIGN.md.
Mon périmètre : src/modules/offline/, api/ et public/icons/ uniquement.
Commence ME-1 en respectant EXACTEMENT les interfaces de src/shared/contracts/. N'écris pas dans vite.config.ts ni package.json : donne-moi la configuration exacte à transmettre à Hayaty. Ne simule jamais une synchronisation réussie. Un test hors ligne se fait uniquement avec npm run build && npm run preview. Les icônes PWA suivent docs/DESIGN.md (portail en anneaux dorés sur fond bleu profond). Termine par le rapport de CLAUDE.md §11.
```

### Jeux — repris par Meymate (avant : Oumar) — `src/modules/games/`, `src/content/games.ts`

OU-1 et OU-2 sont fusionnés dans `master` (faits par Oumar). Meymate reprend à partir d'OU-3, sur `feature/meymate`.

| ID | P | Tâche | Prêt quand |
|---|---|---|---|
| OU-1 | P0 | `content/games.ts` : 5 énigmes (3 indices chacune), 18 questions de quiz (6/6/6), FR/EN, sources | Types respectés, aucun fait inventé |
| OU-2 | P1 | Logique pure : points d'énigme (100 − 20 × indices, min 20), chrono 20 s, scores, alternance des équipes | Tests Vitest |
| OU-3 | P1 | `TreasureHunt` : 5 énigmes, indices, badges, objet secret, sauvegarde via `StorageService` | Mission complète jouable avec les mocks |
| OU-4 | P1 | `FamilyChallenge` : 18 questions, chrono, 2 équipes sur un appareil, résultats | Quiz jouable à deux équipes |
| OU-5 | P1 | Responsive, accessibilité, polish | Tests T-10, T-11 |

Prompt :
```
Je suis Meymate. Je reprends la partie jeux d'Oumar. Lis CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/TASKS.md et docs/DESIGN.md.
Mon périmètre jeux : src/modules/games/, src/content/games.ts et public/images/games/ (en plus de offline et api).
OU-1 (contenu) et OU-2 (logique : scoring.ts, quizTimer.ts, quizMatch.ts) sont déjà dans master : réutilise-les, ne les réécris pas. Commence OU-3 (TreasureHunt) puis OU-4 (FamilyChallenge), exportés depuis src/modules/games/index.ts avec les props ({ services: AppServices; onExit(): void }) d'ARCHITECTURE §4. Sauvegarde uniquement via StorageService. Utilise les composants de src/shared/components/. Pour chaque écran, écris d'abord le brief d'écran en 3 phrases (docs/DESIGN.md §10) et attends mon accord. Termine par le rapport de CLAUDE.md §11.
```

### Hayaty — `src/modules/museum/`, `src/app/`, `src/shared/`, `src/integration/`, `src/content/museum.ts`, configs

| ID | P | Tâche | Prêt quand |
|---|---|---|---|
| M-0 | P0 | Squelette (§3) | Gate 0 |
| HA-1 | P0 | `content/museum.ts` : 3 salles × 4 objets, frise 2006–2046, sources, projections étiquetées | Types respectés, aucun fait inventé |
| HA-2 | P0 | `MuseumHome` + `JourneyLauncher` (« Vivre la traversée ») | Bouton mène à `#/journey` |
| HA-2b | P0 | Composants partagés `Button`, `Card`, `Badge`, `ConnectionBeacon`, `PortalRings`, `Icon`, `LangSwitch` (DESIGN §7), poussés avant H2 | PR fusionnée ; rendu validé sur téléphone |
| HA-3 | P0 | `MuseumRooms` : salles, fiches, retour, dernière position | 3 salles consultables avec les mocks |
| HA-4 | P1 | `Timeline` : navigation par année, filtre par catégorie | Projections visiblement étiquetées |
| HA-5 | P0 | Intégration 1 : remplacer les mocks par `createOfflineServices` (PR Meymate fusionnée) | T-05 passe en `preview` |
| HA-6 | P0 | Intégrer `journey` (PR Khadije) | T-07, T-08, T-09 |
| HA-7 | P1 | Intégrer `games` et `living` | T-10, T-11, T-12 |
| HA-8 | — | Relecture et fusion des PR, ordre : contrats → Meymate (offline) → Khadije → Meymate (jeux) → museum | PR fusionnées |
| HA-9 | — | Tests T-01 à T-15, script de démo | `docs/DEMO_AND_TESTS.md` coché |

Prompt (après M-0) :
```
Je suis Hayaty. Lis CLAUDE.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/TASKS.md et docs/DESIGN.md.
Mon périmètre : src/modules/museum/, src/app/, src/shared/, src/integration/, src/content/museum.ts et les fichiers de config.
Commence HA-1. Chaque objet a une source ; tout élément après 2026 est une projection étiquetée (isProjection: true). Ne modifie aucun module d'un autre membre. Pour chaque écran, écris d'abord le brief d'écran en 3 phrases (docs/DESIGN.md §10) et attends mon accord. Termine par le rapport de CLAUDE.md §11.
```

## 5. Règles de PR

1. PR seulement si `npm run build` passe, le module marche avec les mocks, et `git diff --name-only master` ne montre que des fichiers de ton périmètre.
2. Titre : `[KH-1] Contrôleur de traversée`. Utilise le template `.github/pull_request_template.md`.
3. Hayaty relit (périmètre, contrats, honnêteté, zéro réseau externe) puis fusionne.
4. Après fusion : tous font `git pull` sur `master` et mettent à jour leur branche.
5. **Gel à fin − 3 h** : plus de nouvelle fonctionnalité, seulement des corrections et du polish.

## 6. Demandes entre membres (format)

```
À : Hayaty   De : Meymate
Besoin : …
Pourquoi : …
Impact si refusé : …
```
Ne jamais modifier le fichier d'un autre « en attendant ». Cas courants et exception : voir `CLAUDE.md` §12.

## 7. Version 2 « extraordinaire » (à partir du 03/12/2026)

Objectif : que le jury s'étonne à chaque écran et à chaque clic, en restant **compréhensible en 3 secondes**. Chaque tâche vise un critère officiel du défi (`docs/CHALLENGE.md`) :
**[O]** originalité et aspect ludique · **[H]** qualité du hors ligne / dégradé · **[F]** intérêt pour les familles · **[C]** clarté des messages · **[R]** rapidité de compréhension · **[I]** intégration au projet principal.

Répartition selon ce que chacune préfère :
- **Khadije = le design** (accès à tous les fichiers, CLAUDE.md §3) : l'identité « tunnel de lumière » partout, les 5 événements spectaculaires, le Living Museum.
- **Meymate = les jeux** (et le hors ligne) : deux nouveaux jeux pour les familles, les sons, la simulation de réseau pour la démo.
- **Hayaty = le musée et l'application** : contrats, frise « machine à remonter le temps », musée qui s'éclaire, mode jury, intégration et relecture.

Signature visuelle (DESIGN §11) : le **tunnel de lumière** (`src/shared/components/LightTunnel.tsx`) et le **Portail**. Déjà en place (HA-10, fusionné) : page d'entrée « le Wi-Fi devient tunnel », saut de lumière entre les pages, spectacle de coupure réseau, barre de traversée, 4 portes (ordinateur) + barre du bas de Khadije (téléphone), pages `#/play` (Jeux) et `#/passport` (Carnet).

### 7.1 Ordre et dépendances

| Étape | Quoi | Qui |
|---|---|---|
| 1 | **HA-11** : contrats et routes v2 (petite PR, à fusionner en premier) | Hayaty |
| 2 | Tout le reste en parallèle, avec les mocks | Tous |
| 3 | Intégration toutes les 2 h (`build && preview`, coupure réelle) | Hayaty + l'auteur de la PR |
| fin − 3 h | **Gel** : corrections, polish, répétition de la démo v2 (DEMO_AND_TESTS §5) | Tous |

Seule attente : **HA-11** pour ME-6, ME-7 et ME-9 (nouveaux types). En attendant, Meymate peut commencer l'écran avec ses propres types locaux, puis passer aux contrats.

### 7.2 Khadije — design (tous les fichiers) + `journey/`, `living/`

| ID | P | Tâche | Critères | Prêt quand |
|---|---|---|---|---|
| KH-6 | P1 | **Unifier le design v2** : la signature « tunnel de lumière » sur tous les écrans (musée, salles, fiche, frise, jeux, carnet). Une micro-interaction sur chaque bouton (au survol/appui : une traînée de lumière le traverse, il « s'enfonce » légèrement). Un seul point focal par écran (DESIGN §8). | O, R | Revue d'équipe de 10 min sur téléphone ; T-15 |
| KH-7 | P1 | **Les 5 événements deviennent des scènes** de 1 à 2 s, chacune avec **une icône + une phrase** (critère clarté) : 🌊 Remous : l'eau monte sur les bords de l'écran + tremblement ; 🌑 Tunnel : l'écran plonge dans le tunnel de lumière, les traînées défilent ; 🇬🇧 Contrôle : un tampon « UK BORDER » s'abat et les textes basculent en anglais comme un **tableau d'affichage de gare** (lettres qui tournent) ; 🇫🇷 Retour : lever de soleil, les lettres rebasculent en français ; 🎲 Pause : la carte lanterne s'ouvre et mène à `#/play`. | O, C, R | Les 5 en auto et en manuel ; mouvement réduit = fondu simple ; T-07, T-08 |
| KH-8 | P1 | **Living Museum v2** : les 3 reliques se manipulent (glisser pour tourner, maintenir pour « activer » : la relique s'illumine et raconte sa découverte en une phrase sourcée). | O, F, I | Jouable au doigt et au clavier ; T-12 |
| KH-9 | P2 | **Écrans d'état soignés** : chargement (le Portail), page vide, erreur de sync (toujours un message positif et clair). | C | Aucun écran blanc, aucun message technique |
| KH-10 | — | Recette design : captures 375 px et 1280 px de chaque écran, passage complet au clavier, contraste ≥ 4,5:1, `prefers-reduced-motion`. | C | T-15 coché en entier |

Prompt :
```
Je suis Khadije, responsable du design (accès à tous les fichiers, CLAUDE.md §3). Lis CLAUDE.md, docs/CHALLENGE.md, docs/PRD.md §12, docs/TASKS.md §7 et docs/DESIGN.md en entier (surtout §11, « tunnel de lumière »).
Commence KH-7 (les 5 événements deviennent des scènes), puis KH-6. Réutilise src/shared/components/LightTunnel.tsx et les variables de tokens.css. Quand je modifie le fichier d'un autre membre, je garde son fonctionnement (contrats, StorageService, hors ligne, textes via language.t()) et je le dis dans ma PR. Uniquement transform et opacity, une seule animation continue par écran, prefers-reduced-motion respecté.
Pour chaque écran, écris d'abord le brief en 3 phrases (DESIGN §10) et attends mon accord. Termine par le rapport de CLAUDE.md §11.
```

### 7.3 Meymate — jeux (`games/`, `content/games.ts`) + `offline/`, `api/`

| ID | P | Tâche | Critères | Prêt quand |
|---|---|---|---|---|
| ME-6 | P1 | **Duel face à face** (`#/duel`, composant `FaceOffDuel`) : le téléphone posé à plat entre deux joueurs, l'écran coupé en deux moitiés **à l'endroit pour chacun** (une moitié tournée de 180°). Une question au centre (« Laquelle est la plus ancienne ? », « Vrai ou faux ? ») tirée du contenu du musée et du quiz ; **le premier qui tape la bonne réponse gagne la manche**, une mauvaise réponse bloque 1 s. 7 manches, score animé, revanche. Pendant le contrôle britannique (langue EN), les questions passent en anglais : c'est le **défi bilingue** du texte officiel. Score via `storage.addScore({ game: "duel", … })` ; accepter `"duel"` et `"torch"` dans `offline/storage/normalize.ts` (sinon ces scores sont ignorés à la relecture). | O, F, I | Jouable à deux sur un téléphone ; logique pure testée (manches, blocage, vainqueur) ; T-16 |
| ME-7 ✅ | P1 | **Remplacée le 04/12 par ME-11.** `#/party` est branché (HA-17, PR #57). Suppression de `TorchHunt` faite par Meymate (`TorchHunt.tsx`, `TorchHunt.css`, `torchLogic.ts` et son test, export, textes `torch.*`, `"torch"` retiré de `GAMES`) : **PR de Meymate à venir**. Les anciens scores de la Lampe torche restent sur les appareils mais ne sont plus relus. Pour mémoire : **Lampe torche** (`#/torch`, composant `TorchHunt`) — l'idée « trouve l'objet », améliorée : une scène sombre (un entrepôt du musée en SVG), **le doigt ou la souris devient une lampe torche** qui éclaire un cercle. Consigne : « Trouve le premier smartphone (2007) ». Les objets à trouver sont **les reliques du musée** (`content/museum.ts`, avec leur année). 30 s par niveau, 3 étoiles, un indice (la lampe s'élargit), 5 niveaux. Clavier : flèches pour déplacer la lampe, Entrée pour choisir. Mouvement réduit : la lampe est plus large et ne tremble pas. | O, F, I | Jouable au doigt, à la souris et au clavier ; T-17 |
| ME-8 | P2 | **Sons générés** par le navigateur (Web Audio, **aucun fichier**) : clic de portail, bonne/mauvaise réponse, grondement du tunnel. **Coupés par défaut**, un bouton « Son » les active (choix gardé via `StorageService` préférences si Hayaty ajoute le champ, sinon en mémoire). | O | Aucun son sans action de l'utilisateur ; aucune ressource externe |
| ME-9 | P1 | **Simulation de réseau pour la démo** : implémenter `simulate` / `isSimulated` (contrat `NetworkSimulation`, ARCHITECTURE §9, déjà dans master) dans `createNetworkService`, pour que **la file de sync l'écoute aussi** ; `withNetworkSimulation` (intégration) délèguera alors tout seul. L'état simulé est **toujours affiché comme simulé** (« Simulation : hors ligne »), et la sync se comporte comme en vrai (elle attend). En mode **dégradé** réel ou simulé : envoi de la file reporté, sondes espacées. | H, C | Tests Vitest de `simulate` ; T-18 |
| ME-10 ✅ | — | T-14 complet (hors ligne → jouer → retour en ligne → file vidée, sur Vercel) et décision **D-1** (stockage de `api/sync`) écrite dans ARCHITECTURE §6.4. | H | T-14 coché |
| ME-11 | P1 | **Fête dans le tunnel** (`#/party`, composant `PartyGames`, exporté par `games/index.ts` avec les props `({ services, onExit })`) : 3 mini-jeux à deux sur un téléphone : **Mémoire du musée**, **Course sous la Manche**, **But dans le tunnel**. Remplace la Lampe torche (ME-7). Score via `storage.addScore({ game: "party", … })` (contrat déjà prêt, HA-17) ; accepter `"party"` dans `offline/storage/normalize.ts` (sinon ces scores sont ignorés à la relecture). Brief d'écran en 3 phrases avant de coder (DESIGN §10). | F, O | Jouable à deux sur un téléphone, au clavier, en FR et EN ; logique pure testée ; T-17 |

Prompt :
```
Je suis Meymate : les jeux (src/modules/games/, src/content/games.ts, public/images/games/) et le hors ligne (src/modules/offline/, api/, public/icons/). Lis CLAUDE.md, docs/CHALLENGE.md, docs/PRD.md §12, docs/TASKS.md §7 et docs/DESIGN.md (§11 « tunnel de lumière »).
Commence ME-6 (Duel face à face), puis ME-7 (Lampe torche). Écris d'abord la logique pure (manches, scores, minuterie) avec ses tests Vitest, puis l'écran. Exporte les composants depuis src/modules/games/index.ts avec les props ({ services: AppServices; onExit(): void }). Les questions et objets viennent du contenu existant (aucun fait inventé, sources conservées ; après 2026 = « Projection fictive »). Sauvegarde uniquement via StorageService. Si le contrat (ScoreEntry.game, network.simulate) n'est pas encore dans master, demande à Hayaty (HA-11) et continue avec des types locaux.
Pour chaque écran, écris d'abord le brief en 3 phrases (DESIGN §10) et attends mon accord. Termine par le rapport de CLAUDE.md §11.
```

### 7.4 Hayaty — `museum/`, `app/`, `shared/`, `integration/`, `content/museum.ts`, configs, docs

| ID | P | Tâche | Critères | Prêt quand |
|---|---|---|---|---|
| HA-10 | P1 | ✅ Coque v2 : page d'entrée « le Wi-Fi devient tunnel », saut entre les pages, spectacle de coupure réseau, barre de traversée, 4 portes, `#/play`, `#/passport` | O, C, R, H | Fusionné (PR #31) |
| HA-11 | P0 | ✅ **Contrats et routes v2** (ARCHITECTURE §9) : `ScoreEntry.game` += `"duel" \| "torch"` ; `NetworkService.simulate(state \| null)` + `isSimulated()` ; mocks à jour ; routes `#/duel`, `#/torch` (placeholders jusqu'aux PR de Meymate) ; ARCHITECTURE §3, §4, §5 | — | `build` + tests verts ; PR fusionnée **avant** les autres |
| HA-12 ✅ | P1 | **Frise « machine à remonter le temps »** : une grande molette (glisser, molette, flèches) ; l'année en très grand ; la relique de l'année se transforme ; après 2026, tout devient **hologramme** pointillé avec « Projection fictive ». | O, I | Clavier complet ; projections toujours étiquetées |
| HA-13 ✅ | P1 | **Le musée qui s'éclaire** (DESIGN §5.4) : chaque salle s'allume selon les fiches vues (`completedExhibitions`) ; ouvrir une fiche = la relique « se révèle » (halo + tracé du dessin). | O, I | Visible après 1, 2, 4 fiches |
| HA-14 ✅ | P1 | **Mode jury** (`#/demo`, bouton discret « Démo 3 min ») : visite guidée qui enchaîne les 5 événements (`journey.trigger`), une relique, un jeu, puis la coupure (avec `network.simulate`, affichée « Simulation »). Plan B si le Wi-Fi de la salle pose problème. | R, C | Démo complète en 3 min sans toucher au Wi-Fi |
| HA-15 ✅ | P1 | **Intégrer** les PR de Khadije et Meymate : `#/duel`, `#/torch` dans `#/play`, l'activité « Activités » de la barre du bas, et des tampons du Carnet (duel gagné, 3 étoiles à la lampe). Pause en famille → `#/play`. | I, F | T-16, T-17 en `preview` hors ligne |
| HA-16 ◐ | — | Relecture et fusion (ordre : HA-11 → Meymate → Khadije → Hayaty), tests T-01 à T-20, README pour le jury, démo v2 répétée. **04/12** : PR de Meymate et Khadije fusionnées ; README jury écrit ; v2 compilée testée serveur arrêté, bug de la balise « En ligne » corrigé. Reste : fusionner la dernière PR, tests encore ouverts, répéter la démo. | — | DEMO_AND_TESTS coché |
| HA-17 ◐ | P1 | **Fête dans le tunnel** (demande de Meymate, 04/12). Fait : `ScoreEntry.game` += `"party"` ; route `#/party` (`PartyRoute`, `TorchRoute` supprimée, ancien lien `#/torch` redirigé), carte de l'écran Jeux, barre du bas, tampon du Carnet (une partie enregistrée), étape « jeu » du mode jury, README, script de démo et pitch. Fusionné (PR #57) ; titre des arches coupé sur mobile corrigé (PR #58). Reste : retirer `"torch"` du contrat (`storage.ts`, ARCHITECTURE §3 et §9) **juste après** la fusion de la PR de Meymate qui supprime `TorchHunt` (dans l'autre ordre, le build casse). | I, F | `#/party` jouable hors ligne en `preview` ; T-17 |

Prompt :
```
Je suis Hayaty. Lis CLAUDE.md, docs/CHALLENGE.md, docs/PRD.md §12, docs/TASKS.md §7, docs/ARCHITECTURE.md et docs/DESIGN.md (§11).
Commence HA-11 (contrats et routes v2) : c'est une petite PR à fusionner en premier pour débloquer Meymate. Puis HA-12 (frise machine à remonter le temps). Ne modifie aucun module d'un autre membre. Pour chaque écran, écris d'abord le brief en 3 phrases (DESIGN §10) et attends mon accord. Termine par le rapport de CLAUDE.md §11.
```

### 7.5 Règle d'or v2

Mieux vaut **4 effets parfaits** que 10 à moitié finis. Au gel (fin − 3 h), tout ce qui n'est pas fini et testé hors ligne est retiré de la démo. Ne pas s'étonner soi-même : **le test, c'est qu'un inconnu comprenne l'écran en 3 secondes.**
