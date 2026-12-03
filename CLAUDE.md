# CLAUDE.md — Règles pour Claude Code

> Ce fichier est lu par Claude Code à chaque session. Il prime sur toute instruction qui le contredit, sauf `docs/CHALLENGE.md` (texte officiel du défi) qui prime sur tout.

## 1. Le projet en 3 lignes

**TIME PORTAL 2046** : une PWA React qui transforme la perte de connexion pendant la traversée sous la Manche en voyage dans le temps. Le visiteur explore un musée numérique des réussites de l'Humanité (2006–2046) et joue, **sans Internet**.
Défi : « Mission sous la Manche » (Nuit de l'Info). Équipe : Khadije, Meymate, Hayaty (la partie jeux d'Oumar est reprise par Meymate depuis le 03/12/2026).

**Règle d'or : une version petite mais 100 % fonctionnelle hors ligne vaut mieux qu'une version complète à moitié cassée.**

**Version 2 en cours (depuis le 03/12/2026)** : la répartition et les tâches sont dans `docs/TASKS.md` §7 (Khadije = design, Meymate = jeux et hors ligne, Hayaty = musée, application et intégration), le périmètre dans `docs/PRD.md` §12.

## 2. À lire avant de coder (dans cet ordre)

1. `docs/CHALLENGE.md` : exigences officielles
2. `docs/PRD.md` : ce qu'on construit
3. `docs/ARCHITECTURE.md` : contrats, stockage, sync, PWA
4. `docs/TASKS.md` : tes tâches et leurs dépendances
5. `docs/DEMO_AND_TESTS.md` : les tests T-01 à T-15
6. `docs/DESIGN.md` : direction artistique (**obligatoire avant toute interface**)

## 3. Qui es-tu ? (obligatoire au début de chaque session)

Si l'utilisateur ne l'a pas dit, **demande : « Quel membre es-tu : Khadije, Meymate ou Hayaty ? »**, puis applique la ligne correspondante. Ne devine pas.

| Membre | Dossiers et fichiers AUTORISÉS (lecture et écriture) | Branche |
|---|---|---|
| **Khadije** | **Tous les fichiers du dépôt** (pour le design, voir ci-dessous). Ses modules propres : `src/modules/journey/`, `src/modules/living/`, `public/images/journey/`, `public/images/living/` | `feature/khadije` |
| **Meymate** | `src/modules/offline/`, `api/`, `public/icons/`, **`src/modules/games/`, `src/content/games.ts`, `public/images/games/`** (repris d'Oumar) | `feature/meymate` |
| **Hayaty** | `src/modules/museum/`, `src/app/`, `src/shared/`, `src/integration/`, `src/content/museum.ts`, `public/fonts/`, `public/images/museum/`, `vite.config.ts`, `package.json`, `tsconfig.json`, `.github/`, `docs/`, `CLAUDE.md` | `feature/hayaty` |

**Design (décision d'équipe du 03/12/2026)** : Khadije est responsable du design de toute l'application et a **accès en écriture à tous les fichiers du dépôt** (le garde-fou ci-dessous et §12 ne s'appliquent pas à elle). Quand elle modifie le module d'un autre membre, elle garde son fonctionnement (contrats, sauvegarde via `StorageService`, hors ligne, textes via `language.t()`), le dit dans sa PR, et `npm run build` + `npm test` doivent passer. Les règles du design restent valables : variables de `tokens.css`, aucune couleur en dur, contraste ≥ 4,5:1, `prefers-reduced-motion`, zéro ressource externe. Pour limiter les conflits, prévenez Khadije avant de modifier un fichier qu'elle est en train de restyler.

**Garde-fou : avant CHAQUE création ou modification de fichier, vérifie que le chemin est dans la liste du membre. Si ce n'est pas le cas, ARRÊTE-TOI** et écris à l'utilisateur : « Ce fichier appartient à X. Voici ce que je propose de lui demander : … ». Tu peux **lire** tous les fichiers, jamais modifier ceux des autres.

## 4. Règles d'architecture

- Les modules communiquent **uniquement** via les contrats TypeScript de `src/shared/contracts/`. Aucun import direct du code interne d'un autre module (`import … from "../offline/xxx"` est interdit ; on importe depuis `src/shared/…` ou depuis le `index.ts` d'un module uniquement dans `src/integration/`).
- Ton module reçoit ses services par **props** (`services: AppServices`), jamais en important une implémentation concrète.
- **Un seul système de sauvegarde** : `StorageService` (fourni par Meymate). Interdit : `localStorage`, `sessionStorage`, IndexedDB direct hors de `src/modules/offline/`.
- Chaque module : ses propres fichiers CSS, un `index.ts` qui exporte son API publique, testable seul avec les **mocks** de `src/shared/mocks/`.
- Les contrats ne changent pas sans Hayaty. Si un contrat manque ou est insuffisant : **demande, n'invente pas une autre architecture** (voir §8).
- Aucune nouvelle dépendance npm sans demande à Hayaty (elle seule modifie `package.json`).

## 5. Stack (ne pas en changer)

React 18 · Vite · TypeScript **strict** · CSS maison avec variables (`src/shared/styles/`) — **pas de Tailwind** · animations CSS/SVG — **pas de Framer Motion, pas de 3D** · `vite-plugin-pwa` (Workbox) · `idb` · i18n maison FR/EN · polices locales `@fontsource` · routeur par hash · Vitest (logique pure uniquement) · déploiement HTTPS sur Vercel.

## 6. Zéro réseau dans le parcours

Interdit dans tout le code du parcours : CDN, Google Fonts, images distantes, `fetch` vers un domaine externe, iframes, scripts tiers. Polices (`@fontsource`, embarquées au build) et images sont **locales** (`public/` ou importées). Le seul appel réseau autorisé : `POST /api/sync` et la sonde `GET /api/health`, et uniquement dans `src/modules/offline/`.

## 7. Commandes

```bash
npm install
npm run dev       # développement UNIQUEMENT. Ne prouve rien sur le hors ligne.
npm run build     # doit passer avant toute PR (tsc strict + vite build)
npm run preview   # SEUL moyen de tester le hors ligne : npm run build && npm run preview
npm test          # Vitest
```

**Le Service Worker n'est pas actif en `npm run dev`. Ne jamais déclarer « ça marche hors ligne » après un test en dev.**

## 8. Honnêteté (non négociable)

1. Ne jamais prétendre qu'une fonctionnalité hors ligne marche sans l'avoir **réellement testée** (build + preview + coupure réelle du réseau). Si tu ne peux pas le tester toi-même, dis « non testé » et donne les étapes à l'utilisateur.
2. Ne jamais simuler une synchronisation réussie. Un élément quitte la file **uniquement** si le serveur l'a confirmé. Pas de `setTimeout` qui « fait semblant ».
3. Ne jamais inventer de fait historique ou scientifique. Tout contenu a une `source`. Tout ce qui est après 2026 est une **projection**, avec `isProjection: true`, et affiché avec l'étiquette « Projection fictive / Fictional projection ».
4. Ne pas inventer de fonctionnalité non demandée. Pas de P2 avant que P0 soit terminé **et testé hors ligne**.
5. Si une dépendance, un contrat ou une information manque : **pose la question** plutôt que d'inventer.

## 9. Qualité et accessibilité

- TypeScript strict, pas de `any`, pas de `// @ts-ignore`.
- Accessibilité obligatoire : navigation clavier, `aria-label` sur les boutons-icônes, focus visible, contraste ≥ 4,5:1, `prefers-reduced-motion` respecté (le tremblement ROUGH_SEA doit être désactivable), `lang` du document mis à jour au changement de langue.
- Responsive : mobile (à partir de 360 px, conçu d'abord pour 375 px) et ordinateur.
- Design : suis `docs/DESIGN.md` (variables de `tokens.css`, aucune couleur écrite en dur, brief d'écran en 3 phrases avant de coder, interdits du §8 respectés).
- Les textes visibles passent par `language.t()` (FR et EN complets, jamais de clé manquante).
- Code simple et lisible plutôt qu'architecture complexe.

## 10. Git

- Une branche par membre (`feature/prénom`), jamais de commit direct sur `master`.
- Petits commits clairs (`feat(games): …`, `fix(offline): …`).
- Une Pull Request seulement si : `npm run build` passe, le module fonctionne avec les mocks, aucun fichier hors de ton périmètre n'est modifié (`git diff --name-only master` le prouve).
- Hayaty relit et fusionne. Ne jamais `git push --force`, ne jamais fusionner sa propre PR (sauf Hayaty pour la sienne, après relecture).
- Récupérer le travail d'un autre : attendre que sa PR soit fusionnée dans `master`, puis `git pull`.

## 11. Fin de tâche : rapport obligatoire

À la fin de chaque tâche, termine par :

```
FICHIERS MODIFIÉS : …
COMMANDES LANCÉES : … (résultat)
TESTÉ : … (comment)
NON TESTÉ : … (pourquoi, et comment le tester)
BESOINS ENVERS D'AUTRES MEMBRES : … (ou « aucun »)
```

## 12. Besoin d'un fichier hors de ton périmètre

Tu peux **lire** tous les fichiers. Tu ne **modifies jamais** le fichier d'un autre membre. Ne demande jamais à l'utilisateur d'approuver une modification hors périmètre dans le terminal : refuse, et propose-lui une demande à envoyer au propriétaire.

| Cas | Ce qu'on fait |
|---|---|
| Il manque un champ ou un type dans un contrat, une dépendance npm, une route, une règle dans `vite.config.ts` | Demande à **Hayaty**, qui modifie (elle possède ces fichiers) |
| Bug dans le module d'un autre (ex. `StorageService` plante) | Signale-le au **propriétaire du module**, qui corrige dans son dossier |
| Une méthode manque dans le service d'un autre | **Hayaty** ajoute au contrat, puis le propriétaire implémente |

Pendant l'attente, **continue avec les mocks** : personne ne doit être bloqué.
Format de la demande :

```
À : <propriétaire>   De : <moi>
Besoin : …
Pourquoi : …
Impact si refusé : …
```

Seule exception : le propriétaire dit **explicitement oui** (message écrit). La PR doit alors le dire et nommer la personne qui a donné son accord. Réservé aux urgences.
