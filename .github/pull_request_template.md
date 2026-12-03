## Ce que fait cette PR
<!-- Module + ID de la tâche (ex. KH-1, ME-3, OU-4, HA-2) -->

## Fichiers modifiés hors de mon dossier ?
- [ ] Non (sinon expliquer et nommer le propriétaire qui a donné son accord par écrit)
<!-- Preuve : `git diff --name-only master` ne montre que des fichiers de mon périmètre -->

## Vérifications
- [ ] `npm run typecheck` et `npm run build` passent
- [ ] Testé sur build de prod (`npm run build && npm run preview`)
- [ ] Testé **hors ligne** (Internet coupé + rechargement) — ce qui a été testé : …
- [ ] FR et EN fonctionnent
- [ ] Responsive (375 px, sans défaut jusqu'à 360 px) et clavier
- [ ] Aucune ressource externe, aucun `localStorage`/IndexedDB direct, aucun faux succès de synchro
- [ ] Contenus factuels vérifiés (source renseignée) ; éléments > 2026 marqués « Projection »
- [ ] Design : suit `docs/DESIGN.md` (variables de `tokens.css`, aucune couleur en dur, interdits du §8 respectés)

## Captures (design)
<!-- 1 capture à 375 px et 1 à 1280 px des écrans modifiés -->

## Comment tester
<!-- Étapes -->

## Instructions d'intégration pour Hayaty
<!-- Imports, routes, props -->
