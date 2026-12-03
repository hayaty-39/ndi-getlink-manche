# TIME PORTAL 2046

Défi **Mission sous la Manche** — Nuit de l'Info.
Une PWA qui transforme la perte de connexion sous la Manche en voyage dans le temps (musée 2006–2046, jeux, 5 événements officiels), **entièrement utilisable hors ligne**.

Équipe : Khadije, Meymate, Hayaty.

## Documentation (à lire dans cet ordre)

1. `docs/CHALLENGE.md` — texte officiel du défi
2. `docs/PRD.md` — ce qu'on construit
3. `docs/ARCHITECTURE.md` — comment c'est construit (contrats, stockage, sync, PWA)
4. `docs/TASKS.md` — planning + prompts Claude Code par membre
5. `docs/DEMO_AND_TESTS.md` — tests hors ligne et script de démo
6. `CLAUDE.md` — règles lues automatiquement par Claude Code

## Installation

```bash
npm install
npm run dev        # développement (le hors ligne n'y est PAS représentatif)
npm run build && npm run preview   # test réel de la PWA / hors ligne
npm run typecheck
npm run test
```

## Répartition

| Membre | Dossiers |
|---|---|
| Khadije | `src/modules/journey/`, `src/modules/living/` + design (`docs/DESIGN.md`, `src/shared/styles/`, `src/shared/components/`, CSS des modules) |
| Meymate | `src/modules/offline/`, `api/`, `public/icons/`, `src/modules/games/` (repris d'Oumar) |
| Hayaty | `src/modules/museum/`, `src/app/`, `src/shared/`, `src/integration/` |

Branches : `feature/khadije`, `feature/meymate`, `feature/hayaty`. Pull Requests relues par Hayaty.

## Démo

URL déployée : _à compléter_
Panneau démo : ajouter `?demo=1` à l'URL ou appuyer sur la touche `D`.

## Limites connues

_À compléter en fin de nuit (fonctionnalités P2 non faites, etc.)._
