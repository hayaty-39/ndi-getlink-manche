# TASKS — Planning, dépendances et prompts

> Lis d'abord `CLAUDE.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md` et `docs/DESIGN.md`. H0 = début de la Nuit de l'Info.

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
