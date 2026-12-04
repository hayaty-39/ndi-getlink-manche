# TIME PORTAL 2046

Défi **« Mission sous la Manche »** (Getlink - Eurotunnel), Nuit de l'Info 2026. Équipe : Khadije, Meymate, Hayaty.

> Sous la Manche, le réseau disparaît pendant 35 minutes. Chez nous, c'est là que le voyage commence.

Une application web installable (PWA) : un **musée des réussites de l'Humanité, de 2006 à 2046**, des **jeux en famille** et une **traversée** qui réagit aux 5 événements du défi. Tout marche **sans Internet**.

## Pour le jury : 3 minutes

1. Ouvrir **https://ndi-getlink-manche.vercel.app** (téléphone ou ordinateur). Maintenir le bouton : le symbole Wi-Fi s'éteint et devient le tunnel.
2. En bas de l'accueil, cliquer sur **« Démo 3 min pour le jury »** (ou aller sur `#/demo`), puis **« Lancer la démo 3 min »**. La visite guidée enchaîne 13 étapes toute seule. Une carte en bas de l'écran dit quoi regarder : Pause, Précédent, Suivant, Quitter. La coupure de réseau y est **simulée**, et l'écran affiche toujours « Simulation ».
3. Pour la vraie coupure : couper le Wi-Fi (ou passer en mode avion), puis actualiser. Tout reste là.

## Ce qu'il y a dedans

| Page | Ce qu'on y fait |
|---|---|
| `#/` Accueil | Le musée et le portail pour lancer la traversée |
| `#/rooms`, `#/room/…` | 3 salles, 12 reliques. La salle s'éclaire à chaque fiche ouverte ; à la première visite, la relique se révèle. Chaque fiche cite sa source. |
| `#/timeline` | « La machine à remonter le temps » : on tourne un cadran de 2006 à 2046. Après 2026, tout devient un hologramme étiqueté « Projection fictive ». |
| `#/journey` | La traversée : les 5 événements arrivent dans l'ordre, ou à la main depuis le panneau démo |
| `#/living` | Living Museum : 3 reliques à réveiller (glisser pour tourner, maintenir pour réveiller) |
| `#/play` | Pause en famille, 4 jeux : chasse au trésor, quiz famille, **duel face à face** (le téléphone posé à plat entre deux joueurs), **Fête dans le tunnel** (3 jeux à deux sur un téléphone : Mémoire du musée, Course sous la Manche, But dans le tunnel) |
| `#/passport` | Le carnet de voyage : 12 tampons à gagner, et l'état réel de l'envoi au serveur |
| `#/demo` | Le mode jury : la visite de 3 minutes, et une simulation de réseau à la main |

L'application est en français et en anglais. Elle se navigue au clavier et respecte le réglage « réduire les animations ».

## Les 5 événements du défi

| Événement | Ce que fait l'application |
|---|---|
| Remous | L'écran tremble doucement (rien ne bouge si « réduire les animations » est activé) |
| Entrée dans le tunnel | Tout le site passe en mode sombre ; sur la page de la traversée, des traînées de lumière défilent |
| Contrôle britannique | Tout le site passe en anglais, y compris les questions du duel (le défi bilingue) |
| Retour côté français | Le français revient, et la lumière aussi |
| Pause en famille | L'application propose les jeux (`#/play`) |

Chaque événement s'annonce par une courte scène plein écran, puis par un message qui dit ce qui change. Il marche sur n'importe quelle page.

## Les critères du défi

| Critère | Notre réponse |
|---|---|
| Originalité, aspect ludique | La coupure de réseau n'est pas une erreur : c'est le portail qui s'allume (« Le réseau s'éteint. Le portail s'allume. »). Musée qui s'éclaire, cadran du temps, duel et Fête dans le tunnel, à deux sur un téléphone. |
| Qualité du mode hors ligne ou dégradé | Tout est préchargé ; sauvegarde sur l'appareil ; détection en 3 états : en ligne, connexion faible, hors ligne. En connexion faible, les envois sont reportés et les vérifications du réseau sont espacées. |
| Intérêt pour les familles | 4 jeux à faire ensemble, sur un seul appareil, avec les reliques du musée comme contenu |
| Clarté des messages | Des phrases positives : « Hors ligne : tout reste disponible », « 3 éléments en attente d'envoi ». Jamais de faux succès. |
| Rapidité de compréhension | La page d'entrée explique le concept en une phrase ; le mode jury montre tout en 3 minutes |
| Intégration au projet principal | Modules séparés reliés par des contrats TypeScript ; la traversée s'ajoute au site sans le casser |

## Comment le hors ligne est fait

- **Tout est préchargé** par un Service Worker (Workbox) : la page, le code, 5 polices locales, les 12 reliques et les icônes, soit 28 fichiers. Aucune ressource externe : pas de CDN, pas de Google Fonts, pas d'image distante.
- **La sauvegarde reste sur l'appareil** (IndexedDB) : progression, scores, langue, dernière page.
- **Une file d'envoi vers le serveur** (`POST /api/sync`) : un élément ne quitte la file que si le serveur l'a confirmé. En cas d'échec, il reste sur l'appareil et l'envoi est retenté plus tard. Le serveur ignore les doublons.
- **La détection du réseau** interroge `GET /api/health` (3 s maximum) : en ligne, connexion faible ou hors ligne. La balise en haut à droite affiche toujours l'état réel.

## Limites connues (honnêtement)

- **Stockage du serveur** : sur le déploiement actuel, `api/sync` garde les éléments en mémoire (réponse `durable: false`). L'interface dit donc « confirmé par le serveur », jamais « enregistré définitivement ». Pour un stockage durable, il suffit d'ajouter une base Upstash dans Vercel, sans changer le code (décision D-1, `docs/ARCHITECTURE.md` §6.4).
- **Contenu** : tout ce qui est après 2026 est une projection fictive, toujours étiquetée comme telle. Les faits avant 2026 citent leur source.
- **Mode jury** : la visite ouvre une fiche (CRISPR), qui compte ensuite comme « vue » sur l'appareil.
- **Tests encore ouverts** (voir `docs/DEMO_AND_TESTS.md`) : traversée automatique regardée en entier (T-07), parties complètes du duel et de la lampe hors ligne (T-16, T-17), les 5 scènes en mouvement réduit (T-20), vrai téléphone en mode avion (T-14, T-15).

## Pour les développeurs

```bash
npm install
npm run dev                         # développement (le hors ligne n'y est PAS représentatif)
npm run build && npm run preview    # seul vrai test de la PWA hors ligne
npm run typecheck
npm test                            # Vitest (logique pure)
```

Stack : React 18, Vite, TypeScript strict, CSS maison avec variables, vite-plugin-pwa (Workbox), idb, i18n maison FR/EN, routeur par hash, fonctions Vercel pour `api/`.

Documentation, à lire dans cet ordre :

1. `docs/CHALLENGE.md` : le texte officiel du défi
2. `docs/PRD.md` : ce qu'on construit
3. `docs/ARCHITECTURE.md` : contrats, stockage, synchronisation, PWA
4. `docs/TASKS.md` : les tâches de chaque membre
5. `docs/DEMO_AND_TESTS.md` : les tests T-01 à T-20 et le script de démo
6. `docs/DESIGN.md` : la direction artistique
7. `CLAUDE.md` : les règles lues par Claude Code
8. `docs/PITCH.md` : le pitch devant le jury, phrase par phrase, avec le plan B

| Membre | Partie |
|---|---|
| Khadije | Design de toute l'application ; traversée (`src/modules/journey/`) et Living Museum (`src/modules/living/`) |
| Meymate | Hors ligne et synchronisation (`src/modules/offline/`, `api/`), jeux (`src/modules/games/`) |
| Hayaty | Musée (`src/modules/museum/`), application et intégration (`src/app/`, `src/shared/`, `src/integration/`), documentation |
