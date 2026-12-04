# ARCHITECTURE — TIME PORTAL 2046

> Ce document est la référence technique commune. Les contrats ci-dessous sont créés par Hayaty (tâche M-0) dans `src/shared/contracts/`. **Personne d'autre ne les modifie** : on demande à Hayaty.

## 1. Principe

Chaque module est codé **contre des contrats et des mocks**, jamais contre le code d'un autre. Les vrais services de Meymate remplacent les mocks à l'intégration, sans changer une ligne chez les autres.

```
              ┌────────────── src/app + src/integration (Hayaty) ──────────────┐
              │  routeur hash · AppServices · câblage mock → réel               │
              └───────┬───────────────┬───────────────┬────────────────┬───────┘
                      │               │               │                │
              modules/museum   modules/journey   modules/games    modules/offline
               (Hayaty)         + living          (Meymate)       + api/ (Meymate)
                                (Khadije)
                      └───────────────┴───────┬───────┴────────────────┘
                                              ▼
                               src/shared/contracts (types seulement)
                               src/shared/mocks (implémentations factices)
```

## 2. Arborescence

```
time-portal-2046/
├── CLAUDE.md
├── README.md
├── docs/                      CHALLENGE · PRD · ARCHITECTURE · TASKS · DEMO_AND_TESTS · DESIGN
├── .github/pull_request_template.md
├── api/                       (Meymate)  sync.ts · health.ts  (fonctions Vercel)
├── public/
│   ├── icons/                 (Meymate)  icônes PWA
│   ├── fonts/                 (Hayaty)   réservé : les polices viennent de @fontsource (embarquées au build)
│   └── images/<module>/       images LOCALES (museum : Hayaty · journey, living : Khadije · games : Meymate)
├── src/
│   ├── app/                   (Hayaty)   App.tsx · routes · layout
│   ├── integration/           (Hayaty)   createAppServices.ts · câblage final
│   ├── shared/                (Hayaty)
│   │   ├── contracts/         types et interfaces (voir §3)
│   │   ├── mocks/             services factices en mémoire
│   │   ├── i18n/              LanguageService (implémentation réelle) + dictionnaires communs
│   │   ├── styles/            variables CSS, thème, reset (design : Khadije)
│   │   └── components/        (design : Khadije) composants UI partagés (Button, Card, Badge, ConnectionBeacon, PortalRings, Icon, LangSwitch)
│   ├── content/
│   │   ├── museum.ts          (Hayaty)
│   │   └── games.ts           (Meymate)
│   └── modules/
│       ├── museum/            (Hayaty)   MuseumHome · Rooms · Timeline · JourneyLauncher
│       ├── journey/           (Khadije)  traversée + 5 événements + panneau démo
│       ├── living/            (Khadije)  3 objets interactifs SVG/CSS
│       ├── games/             (Meymate)  TreasureHunt · FamilyChallenge
│       └── offline/           (Meymate)  storage · network · sync · offline (vrais services)
├── tests/                     Vitest (logique pure)
├── vite.config.ts · package.json · tsconfig.json   (Hayaty)
```

## 3. Contrats TypeScript (`src/shared/contracts/`)

### 3.1 `common.ts`
```ts
export type Lang = "fr" | "en";
export type Localized = { fr: string; en: string };
export type Unsubscribe = () => void;
export type Listener<T> = (value: T) => void;
```

### 3.2 `journey.ts`
```ts
export type JourneyState =
  | "idle" | "preparing" | "boarding" | "tunnel" | "returning" | "completed";

export type JourneyEventType =
  | "ROUGH_SEA" | "TUNNEL_ENTRY" | "UK_CONTROL" | "FRANCE_RETURN" | "FAMILY_BREAK";

export interface JourneyEvent {
  type: JourneyEventType;
  source: "auto" | "manual";
  at: number; // Date.now()
}

export interface JourneySnapshot {
  state: JourneyState;
  elapsedMs: number;
  durationMs: number;   // durée indicative de la traversée
  stepIndex: number;
  stepCount: number;
  lastEvent: JourneyEvent | null;
}

export interface JourneyController {
  getSnapshot(): JourneySnapshot;
  start(): void;
  stop(): void;
  reset(): void;
  trigger(type: JourneyEventType): void;               // manuel : panneau démo
  subscribe(l: Listener<JourneySnapshot>): Unsubscribe;
  onEvent(l: Listener<JourneyEvent>): Unsubscribe;
}
```
Qui fait quoi à chaque événement (implémenté dans `modules/journey`, par Khadije) :

| Événement | Effet |
|---|---|
| `ROUGH_SEA` | Tremblement léger (classe CSS ; désactivé si `prefers-reduced-motion`) |
| `TUNNEL_ENTRY` | `document.documentElement.dataset.theme = "dark"` |
| `UK_CONTROL` | `language.setLang("en", "journey")` |
| `FRANCE_RETURN` | `language.setLang("fr", "journey")` |
| `FAMILY_BREAK` | Affiche la proposition d'activité ; le choix appelle `onOpenActivity("treasure" \| "quiz")` (prop) |

### 3.3 `network.ts`
```ts
export type ConnectionState = "online" | "offline" | "degraded";

export interface NetworkService {
  getState(): ConnectionState;
  probe(): Promise<ConnectionState>;   // vérifie réellement (voir §6)
  subscribe(l: Listener<ConnectionState>): Unsubscribe;
}
// v2 : SimulatedState et NetworkSimulation, voir §9
```

### 3.4 `storage.ts` (le SEUL système de sauvegarde)
```ts
export interface ProgressData {
  completedExhibitions: string[];
  solvedRiddles: string[];
  quizScore: number;
  lastVisitedPage: string;
  badges: string[];
  treasurePoints: number;
  hintsUsed: Record<string, number>;   // riddleId → nb d'indices utilisés
}

export interface ScoreEntry {
  id: string;                           // uuid généré par l'appelant
  game: "treasure" | "quiz" | "duel" | "party";   // v2 : voir §9
  label: string;                        // ex. nom d'équipe
  score: number;
  correct: number;
  total: number;
  durationMs: number;
  lang: Lang;
  createdAt: number;
}

export interface Preferences { lang: Lang }

export interface StorageService {
  getProgress(): Promise<ProgressData>;
  updateProgress(patch: Partial<ProgressData>): Promise<ProgressData>;
  addScore(entry: ScoreEntry): Promise<void>;
  getScores(game?: ScoreEntry["game"]): Promise<ScoreEntry[]>;
  getPreferences(): Promise<Preferences>;
  setPreferences(patch: Partial<Preferences>): Promise<void>;
}
```
**Règle** : l'implémentation réelle de `updateProgress` et `addScore` enfile **automatiquement** l'élément dans le `SyncService`. Les modules n'appellent jamais `sync.enqueue` eux-mêmes.

### 3.5 `sync.ts`
```ts
export type SyncKind = "progress" | "score";

export interface SyncItem {
  id: string;            // uuid = clé d'idempotence
  kind: SyncKind;
  payload: unknown;
  createdAt: number;
}

export interface SyncStatus {
  pending: number;
  syncing: boolean;
  lastSyncAt: number | null;
  lastError: string | null;
}

export interface SyncResult {
  ok: boolean;
  sent: number;
  acknowledged: string[]; // ids confirmés par le serveur
  error?: string;
}

export interface SyncService {
  enqueue(item: Omit<SyncItem, "id" | "createdAt">): Promise<void>;
  flush(): Promise<SyncResult>;
  getStatus(): SyncStatus;
  subscribe(l: Listener<SyncStatus>): Unsubscribe;
}
```

### 3.6 `offline.ts`
```ts
export interface OfflineStatus {
  state: "idle" | "preparing" | "ready" | "error";
  cachedAt: number | null;
  error?: string;
}

export interface OfflineService {
  getStatus(): OfflineStatus;
  prepare(): Promise<OfflineStatus>;   // vérifie/précharge ; "ready" seulement si réellement vérifié
  subscribe(l: Listener<OfflineStatus>): Unsubscribe;
}
```

### 3.7 `language.ts`
```ts
export interface LanguageService {
  getLang(): Lang;
  setLang(lang: Lang, reason?: "user" | "journey"): Promise<void>;
  t(key: string, vars?: Record<string, string | number>): string;
  registerMessages(namespace: string, messages: { fr: Record<string, string>; en: Record<string, string> }): void;
  subscribe(l: Listener<Lang>): Unsubscribe;
}
```
Chaque module enregistre **ses propres textes** via `registerMessages("games", {...})` : personne ne touche aux dictionnaires des autres.

### 3.8 `services.ts`
```ts
export interface Services {
  storage: StorageService;
  network: NetworkService;
  sync: SyncService;
  offline: OfflineService;
  language: LanguageService;
}
export interface AppServices extends Services {
  network: NetworkService & NetworkSimulation;   // v2 : voir §9
  journey: JourneyController;
}
```

### 3.9 `content.ts` (formats de contenu)
```ts
export type Category = "invention" | "discovery" | "innovation";

export interface MuseumObject {
  id: string;
  roomId: "inventions" | "discoveries" | "innovations";
  year: number;
  category: Category;
  title: Localized;
  summary: Localized;
  details: Localized;
  imageSrc: string;          // chemin LOCAL
  isProjection: boolean;     // true obligatoire si year > 2026
  source: string | null;     // obligatoire si isProjection === false
}

export interface TimelineEntry {
  year: number;
  category: Category;
  title: Localized;
  objectId?: string;
  isProjection: boolean;
  source: string | null;
}

export interface Riddle {
  id: string;
  order: number;
  question: Localized;
  hints: [Localized, Localized, Localized];
  choices?: Localized[];
  answer: Localized;                 // réponse attendue (ou texte du bon choix)
  correctIndex?: number;
  basePoints: 100;                   // −20 par indice, minimum 20
}

export type QuizLevel = "easy" | "medium" | "hard";
export interface QuizQuestion {
  id: string;
  level: QuizLevel;
  text: Localized;
  choices: [Localized, Localized, Localized, Localized];
  correctIndex: 0 | 1 | 2 | 3;
  source: string | null;
}
```

## 4. API publique de chaque module (`index.ts`)

| Module | Exports | Props / signature |
|---|---|---|
| `journey` (Khadije) | `JourneyExperience`, `createJourneyController` | `JourneyExperience({ services: AppServices; onExit(): void; onOpenActivity(t: "treasure" \| "quiz"): void })` · `createJourneyController(services: Pick<Services,"language"\|"network">): JourneyController` |
| `living` (Khadije) | `LivingMuseum` | `LivingMuseum({ services: Services })` |
| `games` (Meymate) | `TreasureHunt`, `FamilyChallenge` ; v2 : `FaceOffDuel` (ME-6), `PartyGames` (ME-11, remplace `TorchHunt` de ME-7) | `({ services: Services; onExit(): void })` |
| `offline` (Meymate) | `createOfflineServices` | `(language: LanguageService): Pick<Services,"storage"\|"network"\|"sync"\|"offline">` |
| `museum` (Hayaty) | `MuseumHome`, `MuseumRooms`, `Timeline`, `JourneyLauncher` | reçoivent `services: AppServices` |

Seul `src/integration/` importe plusieurs modules ensemble.

## 5. Routes (hash)

| Route | Écran |
|---|---|
| `#/` | Accueil du musée + « Vivre la traversée » |
| `#/rooms` · `#/room/:id` · `#/room/:id/:objectId` | Salles et fiches (la fiche ouverte fait partie de l'adresse : retrouvée après actualisation) |
| `#/timeline` · `#/timeline?year=2015&cat=discovery` | Frise 2006–2046 (année choisie et filtre de catégorie dans l'adresse, retrouvés après actualisation) |
| `#/journey` | Traversée (+ panneau démo) |
| `#/living` | Living Museum |
| `#/hunt` | Chasse au trésor |
| `#/quiz` | Quiz famille |
| `#/play` | Jeux : « Pause en famille », une porte par jeu (v2, Hayaty) |
| `#/passport` | Carnet de voyage : tampons + état de la synchronisation (v2, Hayaty) |
| `#/duel` · `#/party` | Duel face à face (`FaceOffDuel`, HA-15) · Fête dans le tunnel (`PartyGames`, HA-17), jeux de Meymate (`DuelRoute`, `PartyRoute`) ; « Quitter » ramène à `#/play`. L'ancien lien `#/torch` mène à `#/party`. |
| `#/demo` | Mode jury : simulateur de réseau (HA-11), puis visite guidée de 3 minutes (HA-14) |

`lastVisitedPage` (dans `ProgressData`) est mis à jour par le routeur (Hayaty).

## 6. Hors ligne, stockage, synchronisation

### 6.1 PWA (Meymate fournit la logique, Hayaty tient `vite.config.ts`)
- `vite-plugin-pwa`, stratégie `generateSW`/precache Workbox : tout le build (JS, CSS, HTML, `public/images`, `public/fonts`, icônes) est **précaché**.
- `navigateFallback: "/index.html"` pour que l'actualisation hors ligne fonctionne.
- `/api/*` : **jamais mis en cache** (`NetworkOnly`).
- `workbox.globPatterns` : `['**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff2,json,ico,webmanifest}']`. Par défaut `vite-plugin-pwa` ne précache pas les polices (`woff2`) ni les images : sans ce réglage, elles disparaissent hors ligne. Configuré par Hayaty dans `vite.config.ts` (M-0), vérifié par T-05.
- Manifest : nom, icônes 192/512 (+ maskable), `display: standalone`, `theme_color` bleu profond.
- `OfflineService.prepare()` passe en `ready` seulement après vérification réelle (SW actif + ressources clés présentes dans le cache).
- Besoin de changer `vite.config.ts` → Meymate donne la config exacte à Hayaty.

### 6.2 IndexedDB (`idb`), base `timeportal`
| Store | Clé | Contenu |
|---|---|---|
| `progress` | `"main"` | `ProgressData` |
| `scores` | `id` | `ScoreEntry` |
| `syncQueue` | `id` | `SyncItem` |
| `prefs` | `"main"` | `Preferences` |

### 6.3 Détection réseau
- `navigator.onLine === false` → `offline`.
- Sinon `probe()` : `GET /api/health?t=<now>` avec `cache: "no-store"` et timeout 3 s. Échec → `offline` ; réponse > 1,5 s → `degraded` ; sinon `online`.
- Écoute `online`/`offline`, sonde périodique (30 s) et à chaque échec de `fetch`.

### 6.4 Synchronisation (jamais de faux succès)
1. `StorageService` écrit en local, **puis** enfile un `SyncItem` (id = uuid).
2. Sur retour de connexion (ou `flush()` manuel) : `POST /api/sync` avec `{ clientId, items: SyncItem[] }`.
3. Réponse `200 { acknowledged: string[], duplicates: string[] }`.
4. **Un élément est retiré de la file seulement si son id est dans `acknowledged` ou `duplicates`.** Toute autre issue (réseau coupé, 4xx, 5xx, timeout) : la file est conservée, `lastError` est renseigné, un nouvel essai a lieu plus tard (backoff).
5. Idempotence : le serveur déduplique par `id` ; rejouer la même file ne crée aucun doublon.
6. **Décision D-1 (Meymate, 03/12/2026)** : `api/sync` choisit son stockage selon l'environnement (`api/_lib/syncStores.ts`).
   - **Avec les variables Upstash** (`KV_REST_API_URL` + `KV_REST_API_TOKEN`, ou `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) : stockage durable Redis (`SET NX` par id, donc idempotent), réponse `durable: true`.
   - **Sans ces variables** : mémoire de l'instance (éphémère), réponse `durable: false`.
   - **Déploiement actuel** : `durable: false` (vérifié par T-14 le 03/12). L'interface dit donc « envoyé / confirmé par le serveur », jamais « enregistré définitivement ». Aucune réponse « succès » codée en dur.
   - **Pour passer en durable** : ajouter une base Upstash depuis l'onglet Storage de Vercel, puis redéployer ; aucun code à changer.

## 7. Thème, i18n, accessibilité

- Variables CSS dans `src/shared/styles/tokens.css` : définies exactement comme `docs/DESIGN.md` §3 (`--bg`, `--accent`, `--gold-400`, `--ink-100`, `--space-*`…). Thème sombre via `[data-theme="dark"]`.
- `LanguageService` met à jour `<html lang>`, persiste via `StorageService.setPreferences`, et notifie les abonnés.
- Clavier, focus visible, `aria-live="polite"` pour les messages réseau et événements, `prefers-reduced-motion` respecté.

## 8. Règles de changement

| Je veux… | Je fais… |
|---|---|
| Modifier un contrat | Demande à Hayaty (message : quoi, pourquoi, impact) |
| Ajouter une dépendance npm | Demande à Hayaty (nom + raison) |
| Changer `vite.config.ts` | Demande à Hayaty (config exacte fournie) |
| Ajouter une route | Demande à Hayaty |
| Ajouter des textes | `registerMessages` dans mon module |
| Besoin d'un fichier hors de mon périmètre | Voir `CLAUDE.md` §12 |

## 9. Contrats version 2 (HA-11, fait le 03/12/2026)

```ts
// storage.ts
game: "treasure" | "quiz" | "duel" | "party";   // duel : ME-6 ; party : ME-11 (ajouté le 04/12) ; "torch" (ME-7) retiré le 04/12 après la suppression de TorchHunt (PR #60)

// network.ts : NetworkService ne change pas ; on ajoute
export type SimulatedState = Exclude<ConnectionState, "online">;
export interface NetworkSimulation {
  simulate(state: SimulatedState | null): void;   // null = retour au réel ; prévient les abonnés
  isSimulated(): boolean;
}

// services.ts : seul AppServices l'exige (createOfflineServices n'a rien à changer)
export interface AppServices extends Services {
  network: NetworkService & NetworkSimulation;
  journey: JourneyController;
}
```

- **Aujourd'hui** : `src/integration/withNetworkSimulation.ts` ajoute la simulation au NetworkService réel (testé). Le mock `createMockNetwork` sait aussi simuler.
- **ME-9 (Meymate)** : implémenter `simulate` / `isSimulated` dans `createNetworkService` et faire en sorte que la file de sync l'écoute (envoi reporté en hors ligne simulé). `withNetworkSimulation` délègue alors automatiquement au service réel. Tant que ce n'est pas fait, la sync suit le réseau **réel** : le panneau `#/demo` le dit.
- **Affichage** : quand `isSimulated()` est vrai, l'en-tête montre un badge « Simulation » (lien vers `#/demo`) et la scène de coupure ajoute « Simulation de démonstration ».
- **Routes** : `#/duel` et `#/party` affichent les jeux de Meymate (HA-15, HA-17) ; `#/demo` contient la visite guidée de 3 minutes (HA-14, `juryTour.ts` + `JuryTourBar`) et le simulateur de réseau.
- **Scores relus** : `src/modules/offline/storage/normalize.ts` garde les scores `"treasure"`, `"quiz"`, `"duel"` et `"party"`. Les anciens scores `"torch"` restent sur les appareils mais ne sont plus relus.
