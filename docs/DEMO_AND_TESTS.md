# DEMO_AND_TESTS — Tests T-01 à T-15 et script de démo

> **Le hors ligne se teste uniquement avec `npm run build && npm run preview`** (ou sur l'URL Vercel HTTPS), jamais avec `npm run dev`.
> Un test n'est « OK » que si quelqu'un l'a réellement fait. Note : date, personne, appareil, résultat.

## 1. Comment couper Internet réellement

- Chrome → DevTools → Application → Service Workers → cocher **Offline**, **et** couper le Wi-Fi de l'ordinateur / mode avion sur le téléphone.
- Pour prouver qu'il n'y a pas de requête externe : onglet **Network**, filtrer par domaine : aucune requête hors de l'origine de l'app.

## 2. Tests

| ID | Test | Étapes | Attendu | Responsable | Résultat |
|---|---|---|---|---|---|
| T-01 | Build et types | `npm run build` | Aucune erreur TypeScript strict | Tous (avant PR) | ☐ |
| T-02 | Logique pure | `npm test` | Tests Vitest verts (points/indices, chrono, file de sync, séquence d'événements) | Tous | ☐ |
| T-03 | PWA installable, zéro requête externe | Ouvrir `preview` en ligne ; DevTools → Application → Manifest ; Network | Manifest valide, SW actif, installation proposée, **aucune requête hors origine** | Meymate | ☐ |
| T-04 | Préchargement | Ouvrir en ligne, attendre | `OfflineService` passe à `ready` ; ressources visibles dans Cache Storage | Meymate | ☐ |
| T-05 | Coupure réelle + actualisation | Couper Internet, actualiser (F5) sur plusieurs routes | L'app se charge, aucun écran blanc, images et polices présentes | Meymate / Hayaty | ☐ |
| T-06 | Musée hors ligne | Hors ligne : parcourir 3 salles, 12 fiches, la frise | Tout s'affiche, images locales, projections étiquetées | Hayaty | ☐ |
| T-07 | Traversée automatique | Démarrer la traversée hors ligne | Les 5 événements se déclenchent dans l'ordre avec le bon effet | Khadije | ☐ |
| T-08 | Panneau démo | Déclencher chaque événement à la main, hors ligne | Chacun marche, dans n'importe quel ordre, sans casser l'état | Khadije | ☐ |
| T-09 | Langue FR/EN | `UK_CONTROL` puis `FRANCE_RETURN` ; bascule manuelle ; actualiser hors ligne | EN puis FR automatiquement ; choix conservé après refresh ; `<html lang>` à jour ; aucune clé de traduction visible | Hayaty | ☐ |
| T-10 | Chasse au trésor | Hors ligne : 5 énigmes, indices, badges, objet secret | 100 pts − 20 par indice (min 20) ; badges ; écran final avec score | Oumar | ☐ |
| T-11 | Quiz famille | Hors ligne : 18 questions, chrono 20 s, 2 équipes | Alternance des tours, scores, équipe gagnante, résultats FR et EN | Oumar | ☐ |
| T-12 | Living Museum | Hors ligne : 3 objets interactifs | Réagissent au clic/clavier, détails affichés | Khadije | ☐ |
| T-13 | Sauvegarde | Jouer, actualiser hors ligne | Progression, énigmes résolues, scores, dernière page conservés | Meymate | ☐ |
| T-14 | Synchronisation | Hors ligne : jouer (file > 0) ; rétablir Internet ; puis refaire avec le serveur injoignable | Reconnexion → `POST /api/sync` → file vidée, pas de doublon ; serveur injoignable → file **conservée**, erreur visible, aucun faux succès | Meymate | ☐ |
| T-15 | Accessibilité et responsive | Clavier seul ; mobile 360 px ; `prefers-reduced-motion` ; contraste | Tout atteignable au clavier, focus visible, contraste ≥ 4,5:1, tremblement désactivé si réduit, pas de scroll horizontal | Khadije / Hayaty | ☐ |

## 3. Checklists

**Avant chaque PR** : T-01 · T-02 · module testé avec les mocks · périmètre respecté · aucun appel réseau externe.
**Après chaque intégration (H5, puis toutes les 2 h)** : `npm run build && npm run preview` · T-05 · T-13 · parcours complet hors ligne.
**Avant la démo (gel + tests finaux)** : T-01 à T-15 tous cochés, sur ordinateur **et** téléphone.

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

Si la sync ne répond pas : l'app doit afficher l'erreur et garder la file. **On le dit honnêtement au jury** plutôt que de le cacher.
