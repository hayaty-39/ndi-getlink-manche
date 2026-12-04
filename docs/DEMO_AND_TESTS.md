# DEMO_AND_TESTS — Tests T-01 à T-20 et script de démo

> **Le hors ligne se teste uniquement avec `npm run build && npm run preview`** (ou sur l'URL Vercel HTTPS), jamais avec `npm run dev`.
> Un test n'est « OK » que si quelqu'un l'a réellement fait. Note : date, personne, appareil, résultat.

## 1. Comment couper Internet réellement

- Chrome → DevTools → Application → Service Workers → cocher **Offline**, **et** couper le Wi-Fi de l'ordinateur / mode avion sur le téléphone.
- Pour prouver qu'il n'y a pas de requête externe : onglet **Network**, filtrer par domaine : aucune requête hors de l'origine de l'app.

## 2. Tests

| ID | Test | Étapes | Attendu | Responsable | Résultat |
|---|---|---|---|---|---|
| T-01 | Build et types | `npm run build` | Aucune erreur TypeScript strict | Tous (avant PR) | ✅ 04/12 Hayaty (v2) |
| T-02 | Logique pure | `npm test` | Tests Vitest verts (points/indices, chrono, file de sync, séquence d'événements) | Tous | ✅ 04/12 Hayaty (264 tests) |
| T-03 | PWA installable, zéro requête externe | Ouvrir `preview` en ligne ; DevTools → Application → Manifest ; Network | Manifest valide, SW actif, installation proposée, **aucune requête hors origine** | Meymate | ✅ 03/12 Hayaty (SW actif, installée sur téléphone) |
| T-04 | Préchargement | Ouvrir en ligne, attendre | `OfflineService` passe à `ready` ; ressources visibles dans Cache Storage | Meymate | ✅ 03/12 Hayaty (Chrome, hors connexion) |
| T-05 | Coupure réelle + actualisation | Couper Internet, actualiser (F5) sur plusieurs routes | L'app se charge, aucun écran blanc, images et polices présentes | Meymate / Hayaty | ✅ 03/12 Hayaty (F5 hors ligne) |
| T-06 | Musée hors ligne | Hors ligne : parcourir 3 salles, 12 fiches, la frise | Tout s'affiche, images locales, projections étiquetées | Hayaty | ✅ 03/12 Hayaty (hors ligne) |
| T-07 | Traversée automatique | Démarrer la traversée hors ligne | Les 5 événements se déclenchent dans l'ordre avec le bon effet | Khadije | ✅ 04/12 Khadije, iPhone Safari, site Vercel, **vrai mode avion** : le portail s'ouvre et la traversée démarre hors ligne (chrono 00:12 → 00:23, Embarquement, coupe du tunnel affichée, Panneau démo utilisable). Plus tôt le même jour, traversée complète **en ligne** : 5 événements dans l'ordre avec leur effet (remous 00:45, entrée du tunnel 01:30, contrôle UK 02:30 et passage en anglais, retour France 03:30 et retour au français, pause en famille 04:15 avec « Choisir un jeu »), navette aller-retour dans la coupe du tunnel, « Arrivée » à 05:00 |
| T-08 | Panneau démo | Déclencher chaque événement à la main, hors ligne | Chacun marche, dans n'importe quel ordre, sans casser l'état | Khadije | ✅ 03/12 Hayaty (hors ligne) |
| T-09 | Langue FR/EN | `UK_CONTROL` puis `FRANCE_RETURN` ; bascule manuelle ; actualiser hors ligne | EN puis FR automatiquement ; choix conservé après refresh ; `<html lang>` à jour ; aucune clé de traduction visible | Hayaty | ✅ 03/12 Hayaty (hors ligne + F5) |
| T-10 | Chasse au trésor | Hors ligne : 5 énigmes, indices, badges, objet secret | 100 pts − 20 par indice (min 20) ; badges ; écran final avec score | Meymate | ✅ 03/12 Hayaty (hors ligne) |
| T-11 | Quiz famille | Hors ligne : 18 questions, chrono 20 s, 2 équipes | Alternance des tours, scores, équipe gagnante, résultats FR et EN | Meymate | ✅ 03/12 Hayaty (hors ligne) |
| T-12 | Living Museum | Hors ligne : 3 objets interactifs | Réagissent au clic/clavier, détails affichés | Khadije | ✅ 03/12 Hayaty (hors ligne) |
| T-13 | Sauvegarde | Jouer, actualiser hors ligne | Progression, énigmes résolues, scores, dernière page conservés | Meymate | ✅ 03/12 Hayaty (hors ligne + F5) |
| T-14 | Synchronisation | Hors ligne : jouer (file > 0) ; rétablir Internet ; puis refaire avec le serveur injoignable | Reconnexion → `POST /api/sync` → file vidée, pas de doublon ; serveur injoignable → file **conservée**, erreur visible, aucun faux succès | Meymate | ✅ 03/12 (Meymate, Edge sans écran, site Vercel, coupure émulée) · ✅ 04/12 Khadije, iPhone Safari, site Vercel, vrai mode avion : 1 élément en file hors ligne (bouton grisé, message clair) ; au retour du réseau, 1er essai « Pas de réponse du serveur » pendant « Réseau faible » (file conservée, aucun faux succès), puis envoi automatique : « Rien en attente : tout est envoyé », « 1 élément(s) confirmé(s) par le serveur » ; 04/12 01:42, après #51 : le message « Le réseau revient. Tout est synchronisé. » s'affiche en bas, au-dessus des onglets, l'en-tête reste visible ; reste : Android (Meymate) |
| T-15 | Accessibilité et responsive | Clavier seul ; mobile 360 px ; `prefers-reduced-motion` ; contraste | Tout atteignable au clavier, focus visible, contraste ≥ 4,5:1, tremblement désactivé si réduit, pas de scroll horizontal | Khadije / Hayaty | ✅ 03/12 Khadije (KH-10, navigateur) : 360 et 1280 px, contraste, clavier sur 9 écrans, règles de mouvement réduit OK ; 04/12 Khadije, iPhone Safari, site Vercel, réglage iOS « Réduire les animations » activé : tout immobile (anneaux de l'accueil, vagues et navette de la coupe du tunnel, pas de tremblement au Remous, pas d'anneau ni de dépliage dans la Mémoire, pas de reflet sur les boutons) ; écrans vus sur téléphone sans débordement |

Légende : ✅ fait et réussi · ◐ fait en partie (voir le journal) · ☐ pas encore fait.

### Journal des tests

**03/12/2026 — Hayaty (avec Claude Code)** · PC Windows · navigateur intégré de Claude (Chromium) · `npm run build && npm run preview` · **en ligne uniquement** : le Service Worker ne s'enregistre pas dans ce navigateur, donc **aucun test hors ligne n'a été fait**.

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-01 | `npm run build` (tsc strict + vite build) | OK, 33 fichiers précachés |
| T-02 | `npm test` | OK, 20 fichiers, 191 tests (dont points, indices, chrono et quiz des jeux) |
| T-03 | Manifeste généré avec les 4 icônes ; toutes les ressources chargées sont de la même origine | OK pour « zéro requête externe ». SW actif et installation : **à faire dans Chrome** |
| T-06 | 3 salles, 12 fiches, frise : 12 reliques chargées, étiquette « Projection fictive » sur 2038, 2042, 2046 | OK en ligne. **Hors ligne à faire** |
| T-08 | Les 5 boutons du panneau démo : tremblement, thème sombre, anglais, français, pause en famille → `#/hunt` | OK en ligne. **Hors ligne à faire** (Khadije) |
| T-09 | `UK_CONTROL` → EN, `FRANCE_RETURN` → FR, `<html lang>` à jour ; bascule manuelle conservée après F5 (IndexedDB) ; 23 routes × FR/EN sans clé de traduction visible | OK en ligne. **F5 hors ligne à faire** |
| T-12 | Les 3 reliques du Living Museum se réveillent | OK en ligne. Clavier et hors ligne à faire (Khadije) |
| T-13 | Langue, fiches vues et dernière page conservées après F5 | OK en ligne. **Hors ligne, énigmes et scores à faire** (jeux absents) |
| T-15 | 23 routes à 360 px et 10 routes à 1280 px sans scroll horizontal ; contrastes des couleurs du système ≥ 7:1 ; Tab sur l'accueil : ordre logique, focus visible | Partiel. Reste : clavier sur les autres écrans, `prefers-reduced-motion`, vrai téléphone |
| T-15 (KH-10, 03/12, Khadije) | 17 routes à 360 px et 15 routes à 1280 px sans scroll horizontal ; contraste mesuré sur le texte réel de 10 routes, thème clair et sombre : minimum 6,74:1 ; Tab réel sur accueil, Living Museum, Jeux, Carnet, Frise, Chasse, Quiz, Traversée : ordre logique, focus visible partout, champs étiquetés ; chaque animation infinie a une règle `prefers-reduced-motion` (et la règle globale de `base.css`) | OK dans le navigateur. Reste : vrai téléphone ; mouvement réduit vérifié en vrai seulement sur la Traversée |

| T-10 | Partie complète de la chasse : 1 indice sur l'énigme 1 (80 pts) puis 4 bonnes réponses (+100) = 480 ; 5 badges, objet secret « Projection fictive » ; écran final conservé après F5 ; « Retour au musée » → `#/` ; FR et EN, 360 px sans scroll horizontal | OK en ligne (03/12, Hayaty). **Hors ligne à faire** |
| T-11 | Duel complet : écran « on est prêts » entre les tours, alternance Équipe 1 / Équipe 2 sur 18 questions, chrono qui décompte (20 → 18 s), points, écran « Équipe 1 gagne ! » 4–1 ; FR et EN, 360 px | OK en ligne (03/12, Hayaty). Fin du chrono (temps écoulé) et **hors ligne à faire** |

**03/12/2026 — Hayaty** · Chrome sur PC (`npm run preview`, « Hors connexion » dans DevTools) et téléphone :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-03 | Service Worker `sw.js` « activé et en cours d'exécution », clients `#/` et `#/quiz` | OK |
| T-04 | Case « Hors connexion » cochée dans DevTools : l'accueil s'affiche | OK |
| T-04 à T-13 | Toujours hors connexion : salles, fiches, frise, traversée (panneau démo), Living Museum, chasse au trésor et quiz complets, F5 sur plusieurs pages | OK (résultat rapporté par Hayaty) |
| T-03 | Installation de la PWA sur un vrai téléphone depuis l'URL Vercel | OK (rapporté par Hayaty) |

**03/12/2026 — Hayaty (avec Claude Code)** · déploiement Vercel https://ndi-getlink-manche.vercel.app :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-14 | `GET /api/health` → 200 `{"ok":true,"service":"timeportal"}` ; la balise affiche « En ligne » ; `index`, `sw.js` et le manifeste répondent 200 en HTTPS | En partie |
| T-14 | `POST /api/sync` et `GET /api/sync` → **500 `FUNCTION_INVOCATION_FAILED`** : la fonction plante avant de répondre (le GET devrait donner 405). Cause probable : imports relatifs sans extension (`./_lib/syncCore`) dans un projet `"type": "module"`, que Node ne résout pas sur Vercel | **Échec**, signalé à Meymate. La file de sync ne peut pas se vider (elle garde ses éléments : pas de faux succès) |

**03/12/2026 — Khadije** · Chrome sur PC, site Vercel, Windows → Accessibilité → Effets visuels → « Effets d'animation » désactivé :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-15 | Portail de départ : anneaux immobiles · Remous : pas de tremblement, annonce « Le tremblement est désactivé » · Tunnel : thème sombre, traînées immobiles · Contrôle britannique : tampon fixe, interface en anglais · Retour côté français : interface en français · Pause en famille : carte ouverte | OK (mouvement réduit) |

**03/12/2026 — Hayaty (avec Claude Code)** · après la correction de Meymate (imports `.js`) :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-14 | `GET /api/sync` → 405, `POST /api/sync` `{}` → 400 « invalid clientId », un vrai envoi depuis l'app → 200 | En partie : reste le cycle complet (hors ligne → jeu → retour en ligne → file vidée) |

**03/12/2026 — Meymate** · Edge sans écran, site Vercel, coupure de réseau émulée :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-14 | Hors ligne → quiz → 3 éléments en file, aucun envoi | OK |
| T-14 | Retour du réseau → 1 `POST` 200, 3/3 confirmés, 0 doublon, file vide | OK |
| T-14 | `/api/sync` bloqué → file conservée, « Pas de réponse du serveur », aucun faux succès ; déblocage → file vidée en 2 s | OK |
| T-14 | Réponse du serveur `durable: false` (stockage en mémoire, décision D-1) | Conforme à D-1 |

**04/12/2026 — Hayaty (avec Claude Code, HA-16)** · version v2 compilée (`npm run build && npm run preview`), navigateur intégré, puis **serveur arrêté** (le site n'est plus joignable du tout ; `navigator.onLine` reste vrai, c'est le cas « Wi-Fi sans Internet ») :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| T-03 / T-04 | Service Worker actif et qui contrôle la page ; cache `workbox-precache` : 28 fichiers uniques (33 entrées avec doublons) : page, JS, CSS, 5 polices, 12 reliques, icônes, manifeste | OK |
| T-05 / T-06 | Serveur arrêté, actualisation : l'app se charge ; 12 routes v2 sans écran blanc (`#/rooms`, une fiche, `#/timeline?year=2042`, `#/journey`, `#/living`, `#/hunt`, `#/quiz`, `#/play`, `#/duel`, `#/torch`, `#/passport`, `#/demo`) ; F5 sur `#/torch` ; image de relique et police servies par le cache (200) | OK |
| T-17 (en partie) | Lampe torche lancée sans serveur : niveau 1/5, consigne, chrono 30 s, indice | OK (partie complète : Meymate) |
| Balise de connexion | **Bug trouvé et corrigé** : sans serveur, la sonde `/api/health` échoue en 10 ms, avant que l'en-tête s'abonne ; la balise restait « En ligne » pour toujours (le service ne prévient qu'au changement). Correction dans `src/app/hooks.ts` et `LangSwitch` : s'abonner puis relire l'état. Après correction : « Hors ligne » dès le chargement, serveur arrêté ou sans `/api` | OK après correction |

**04/12/2026 — Hayaty (avec Claude Code)** · site Vercel https://ndi-getlink-manche.vercel.app, navigateur intégré, mode jury (`#/demo`) :

| Test | Ce qui a été vérifié | Résultat |
|---|---|---|
| Mise à jour | Au premier chargement, le navigateur affichait encore l'**ancienne version v1** gardée par le Service Worker ; la v2 n'est apparue qu'après une actualisation | ⚠ Corrigé le 04/12 (`src/app/freshVersion.ts`) : quand la nouvelle version prend la main, la page se recharge **une fois**, pendant la page d'entrée ou dans les 10 premières secondes, jamais en pleine visite. Vérifié avec deux versions successives en `preview` : passage seul de A à B. Tant que ce correctif n'est pas en ligne, actualiser une fois l'appareil de démo |
| T-18 | Visite guidée : 13 étapes, bonnes pages, anglais puis français, Lampe torche | OK |
| T-18 | Coupure simulée sur le Carnet : écran noir « Le réseau s'éteint. / Le portail s'allume. » + « (Simulation de démonstration : le vrai réseau n'est pas coupé.) » ; badge SIMULATION ; balise « Hors ligne » ; « 1 élément en attente d'envoi », bouton d'envoi désactivé | OK |
| T-18 | Retour au réseau réel : « Le réseau revient. Envoi de vos souvenirs en cours (1 en attente)… », puis `POST /api/sync` 200 et « Rien en attente : tout est envoyé » ; aucun message d'échec | OK |
| Réseau lent | Juste après le retour, une sonde `/api/health` a mis plus de 3 s (fonction Vercel « froide ») : la balise est passée à « Réseau faible », et c'est vrai. L'envoi a quand même réussi | ⚠ Avant la démo : ouvrir le site 1 à 2 min avant, pour « réveiller » le serveur |
| Affichage | Sur téléphone, le badge SIMULATION (sous l'en-tête) recouvre la fin de la barre Folkestone → Calais | Détail visuel signalé à Khadije |

**Pas encore faits** : dans T-11, le chrono qui arrive à 0 ; dans T-14, Android en mode avion (iPhone fait le 04/12).

**Bon à savoir pour les tests en local** : `npm run preview` ne sert pas les fonctions `api/`. La balise de connexion affiche donc « Hors ligne » même avec Internet, et la file de sync reste en attente. C'est le comportement honnête attendu : la vraie synchronisation se teste sur l'URL Vercel.

## 3. Checklists

**Avant chaque PR** : T-01 · T-02 · module testé avec les mocks · périmètre respecté · aucun appel réseau externe.
**Après chaque intégration (H5, puis toutes les 2 h)** : `npm run build && npm run preview` · T-05 · T-13 · parcours complet hors ligne.
**Avant la démo (gel + tests finaux)** : T-01 à T-20 tous cochés, sur ordinateur **et** téléphone.

## 4. Script de démo (≈ 5 minutes)

Préparation (avant de passer devant le jury) :
1. Ouvrir l'URL HTTPS Vercel **en ligne**, attendre `ready`, installer la PWA.
2. Vider la progression, vérifier la langue FR.
3. Avoir un plan B : `npm run build && npm run preview` en local sur l'ordinateur.

Déroulé :
1. **Accueil (0:30)** : « Voici le musée des réussites de l'Humanité. » Cliquer **Vivre la traversée**.
2. **Préchargement (0:30)** : montrer le statut « prêt hors ligne ».
3. **Coupure réelle (0:20)** : couper le Wi-Fi devant le jury, actualiser : l'app se charge.
4. **Traversée (1:00)** : démarrer ; laisser tourner puis, au panneau démo, déclencher `ROUGH_SEA` (tremblement), `TUNNEL_ENTRY` (mode sombre), `UK_CONTROL` (anglais), `FRANCE_RETURN` (français).
5. **Pause en famille (0:20)** : `FAMILY_BREAK` → proposition d'activité hors ligne.
6. **Musée et frise (0:40)** : ouvrir une salle, une fiche, la frise ; montrer l'étiquette « Projection fictive » sur un élément 2046.
7. **Jeux (1:00)** : une énigme avec indice (points qui baissent), puis quelques questions du quiz à deux équipes.
8. **Sauvegarde (0:20)** : actualiser, la progression est conservée.
9. **Reconnexion (0:30)** : rétablir Internet, montrer la file de synchronisation qui se vide (avec le vrai endpoint).
10. **Conclusion (0:10)** : « La traversée ne coupe pas l'expérience, elle devient l'expérience. »

**État au 03/12** : l'étape 7 (jeux) est jouable depuis HA-7. L'étape 9 n'est possible que sur l'URL Vercel (pas avec `npm run preview`).

Si la sync ne répond pas : l'app doit afficher l'erreur et garder la file. **On le dit honnêtement au jury** plutôt que de le cacher.

## 5. Version 2 : nouveaux tests et démo

| ID | Test | Étapes | Attendu | Responsable | Résultat |
|---|---|---|---|---|---|
| T-16 | Duel face à face | Hors ligne, téléphone à plat, deux joueurs : 7 manches ; une mauvaise réponse ; passer en anglais | Chaque moitié est à l'endroit pour son joueur ; blocage 1 s après une erreur ; vainqueur annoncé ; questions en anglais en EN ; score enregistré | Meymate | ☐ |
| T-17 | Fête dans le tunnel (remplace la Lampe torche, 04/12) | Hors ligne, deux joueurs sur un téléphone : Mémoire du musée, Course sous la Manche, But dans le tunnel ; puis en anglais, au clavier et en mouvement réduit | Chaque mini-jeu se joue à deux sur le même écran ; vainqueur annoncé ; score enregistré (`game: "party"`) et relu après actualisation ; textes en anglais en EN ; jouable au clavier ; mouvement réduit respecté | Meymate | ◐ 04/12 Meymate, **en partie** (Mémoire du musée seulement ; Course et But pas encore faits). Branche de Hayaty (745a899) + 5a6ea73, build OK, 295 tests OK ; serveur arrêté et Edge hors ligne, 375 px : rechargement depuis le cache ; arche « Fête dans le tunnel » et onglet Activités actif ; `#/torch` affiche la Fête ; Mémoire joué en entier, début au clavier, vainqueur annoncé ; 2 scores `party` enregistrés, 3 éléments en attente, aucun envoi tenté ; après actualisation hors ligne, tampon « Obtenu » ; EN complet ; mouvement réduit sans animation ; au retour du réseau, 7 éléments en 1 `POST /api/sync` (200), file vidée, 0 erreur. **Retesté par Meymate** sur master avec la suppression de `TorchHunt` (sa copie locale, même coupure réelle, Edge 375 px) : mêmes résultats ; 04/12 Khadije, iPhone Safari, site Vercel : nouveau design de la Mémoire (dos en arches, côté actif allumé, anneau de lumière à chaque paire) OK ; page Jouer : titres des 4 arches entiers (bug du titre coupé corrigé, PR #58) |
| T-18 | Simulation de réseau | Mode jury ou panneau démo : simuler « hors ligne » puis « dégradé » puis revenir | Toujours affiché « Simulation » ; spectacle de coupure ; la file de sync attend ; retour au réel propre | Meymate / Hayaty | ✅ 04/12 Hayaty (site Vercel, mode jury) : grand moment de coupure, « Simulation » partout, file en attente sans envoi, retour au réel puis file vidée (`POST /api/sync` 200) |
| T-19 | Page d'entrée et coupure réelle | Ouvrir l'app ; maintenir le bouton ; puis, sur Vercel, couper le Wi-Fi puis le rallumer | Le Wi-Fi meurt et devient le tunnel ; « Le réseau s'éteint. Le portail s'allume. » ; au retour, le bandeau suit la vraie file de sync | Hayaty | ✅ 04/12 Hayaty (site Vercel, vraie coupure ; résultat rapporté par Hayaty) |
| T-20 | Les 5 scènes d'événements | Déclencher chaque événement (auto et manuel), mouvement normal puis réduit | Une icône + une phrase par événement ; tableau de gare FR→EN ; mouvement réduit = fondu | Khadije | ☐ |

### Script de démo v2 (≈ 5 minutes)

1. **Entrée (0:30)** : la page Wi-Fi. « Pendant la traversée, le réseau disparaît. Chez nous, c'est là que tout commence. » Maintenir le bouton : le Wi-Fi devient le tunnel.
2. **Musée (0:40)** : une salle qui s'éclaire, une fiche qui se révèle, la frise « machine à remonter le temps » jusqu'à une projection 2046 étiquetée.
3. **Coupure réelle (0:30)** : couper le Wi-Fi devant le jury : « Le réseau s'éteint. Le portail s'allume. » Actualiser : tout marche.
4. **Traversée (1:00)** : les 5 scènes (eau, tunnel, tampon et tableau de gare en anglais, lever de soleil, lanterne).
5. **Pause en famille (1:00)** : un Duel face à face avec un membre du jury, puis 20 s de Fête dans le tunnel (Mémoire du musée).
6. **Carnet (0:20)** : les tampons gagnés, « 3 éléments en attente d'envoi ».
7. **Retour du réseau (0:30)** : rallumer le Wi-Fi : la vague de lumière, « Tout est synchronisé ».
8. **Conclusion (0:10)** : « La traversée ne coupe pas l'expérience, elle devient l'expérience. »

Plan B : le **mode jury** (`#/demo`) rejoue tout en 3 minutes avec une coupure **simulée** (affichée comme telle).

Texte complet, phrase par phrase (qui parle, quoi montrer, quoi dire, plan B) : `docs/PITCH.md`.

**Mode jury (HA-14)** : lien « Démo 3 min pour le jury » en bas de l'accueil, ou `#/demo` → « Lancer la démo 3 min ». 13 étapes (accueil, salle, relique, frise 2046, traversée + 5 événements, Fête dans le tunnel, coupure simulée sur le Carnet, retour au réseau réel). Pause / Précédent / Suivant / Quitter sur la carte en bas de l'écran. Quitter rend toujours le réseau réel et remet la traversée à zéro. À savoir : la visite ouvre une fiche (CRISPR), qui compte comme « vue » dans la progression de l'appareil.
