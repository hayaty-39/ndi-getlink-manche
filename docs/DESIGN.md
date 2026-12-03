# DESIGN — Direction artistique de TIME PORTAL 2046

> Lu par tous les Claude Code avant toute interface. **Le design est commun** (mêmes règles, mêmes variables) mais **chaque membre dessine les écrans de son module**. Hayaty garde le système (`src/shared/styles/`, `src/shared/components/`) et valide le rendu à chaque PR.

> **Responsable du design : Khadije** (décision d'équipe du 03/12/2026, voir `CLAUDE.md` §3). Elle a accès à tous les fichiers du dépôt pour faire évoluer le design.

## 1. Pourquoi ce fichier

Sans consigne précise, une IA produit toujours le même design « moyen » (dégradé violet, hero centré, trois cartes identiques). Ici on lui donne un **concept fort, des valeurs exactes et une liste d'interdits**. Tu n'es pas un générateur de templates : tu es un **ingénieur en design** qui conçoit une expérience cinématographique, avec le goût et la rigueur d'un directeur artistique.

## 2. Le concept : « Lumière dans l'abysse »

Le visiteur descend sous la mer. Tout est profond, bleu, presque noir. **La lumière dorée, c'est la connaissance** : chaque découverte allume le musée un peu plus.

- Le tunnel = une descente vers le noir, où seules les réussites de l'Humanité brillent.
- Le hors ligne n'est jamais une panne : c'est **le silence de l'abysse** où l'on voit mieux la lumière.
- Le futur (2027–2046) apparaît comme un **hologramme** : contour pointillé, légère transparence, scintillement. Les projections se voient au premier coup d'œil.

## 3. Variables (`src/shared/styles/tokens.css`)

```css
:root {
  /* Bleus profonds (couleur principale) */
  --abyss-950: #040916;
  --abyss-900: #070F26;
  --blue-800:  #0B1B4D;   /* fond principal du musée */
  --blue-600:  #1A3A9C;
  --blue-400:  #4C74E8;
  /* Lumière */
  --gold-400:  #F2C14E;   /* découvertes, récompenses, focus */
  --gold-200:  #FFE3A0;
  --cyan-300:  #7FD8FF;   /* signal en ligne, salle Découvertes */
  --ice-200:   #CFE0FF;   /* salle Innovations */
  /* Texte */
  --ink-100:   #F4F6FF;   /* texte important (blanc) */
  --ink-300:   #A9B6DC;   /* texte secondaire */
  /* Rôles */
  --bg:        var(--blue-800);
  --bg-deep:   var(--abyss-900);
  --surface:   rgba(255,255,255,0.06);
  --surface-strong: rgba(255,255,255,0.12);
  --border:    rgba(207,224,255,0.18);
  --accent:    var(--gold-400);
  --signal-online:   var(--cyan-300);
  --signal-offline:  var(--gold-400);   /* pas de rouge alarmant */
  --signal-degraded: #FF9F5A;
  /* Échelle */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px; --space-16: 64px;
  --radius-s: 10px; --radius-m: 18px; --radius-l: 28px;
  --ease-out: cubic-bezier(.2,.8,.2,1);
  --dur-fast: 200ms; --dur-base: 400ms; --dur-slow: 800ms;
}
[data-theme="dark"] {            /* TUNNEL_ENTRY */
  --bg: var(--abyss-950);
  --bg-deep: #02050D;
  --surface: rgba(255,255,255,0.04);
  --ink-300: #8D9BC4;
}
```
Accents par salle (variable `--room-accent`) : Inventions = `--gold-400` · Découvertes = `--cyan-300` · Innovations = `--ice-200`.
Contraste : texte ≥ 4,5:1 (les valeurs ci-dessus le respectent ; vérifie toute nouvelle couleur).

## 4. Typographie (100 % locale, aucune police externe)

| Rôle | Police | Usage |
|---|---|---|
| Affichage | **Unbounded** 600 | Années (2046), titre du portail, chiffres de score. Large, futuriste. |
| Éditorial | **Instrument Serif** (romain + italique) | Titres de fiches, citations, noms d'objets : l'élégance d'un musée. |
| Texte | **Instrument Sans** 400/600 | Interface, paragraphes, boutons. |

Installation (Hayaty, dans M-0) : `npm i @fontsource/unbounded @fontsource/instrument-serif @fontsource/instrument-sans`, puis dans `src/main.tsx` : `import "@fontsource/unbounded/latin-600.css"`, `"@fontsource/instrument-serif/latin-400.css"`, `"@fontsource/instrument-serif/latin-400-italic.css"`, `"@fontsource/instrument-sans/latin-400.css"`, `"@fontsource/instrument-sans/latin-600.css"`. Les `.woff2` sont embarqués dans le build ; **`woff2` doit figurer dans `globPatterns` de Workbox** pour être précachés (Meymate/Hayaty). Vérifier en hors ligne (T-05).
Échelle : texte 16–18 px, titres en `clamp()`. Les très grandes années (jusqu'à 30vw) servent de **filigrane** derrière le contenu.

## 5. Éléments signature (ce qui rend le projet unique)

1. **Le Portail** : anneaux concentriques en SVG vus en perspective, qui tournent à des vitesses différentes ; à l'ouverture ils s'écartent et l'écran « tombe » dedans. Utilisé à l'accueil, au lancement de la traversée, en loader.
2. **Le Fil du Temps** (frise) : un fil doré lumineux avec des nœuds par année. Il devient **pointillé et holographique après 2026** et porte l'étiquette « Projection fictive / Fictional projection ».
3. **Reliques lumineuses** : chaque objet est un dessin au trait doré (SVG, 1,5 px) sur un socle, avec un halo doux sur l'objet focal uniquement.
4. **Le musée qui s'éclaire** (P1) : l'intensité lumineuse d'une salle augmente avec `completedExhibitions` (donnée existante, aucun nouveau contrat).
5. **Le tunnel** : au `TUNNEL_ENTRY`, transition de 800 ms vers `data-theme="dark"` + traînées de lumière en perspective (CSS) qui défilent. `ROUGH_SEA` : tremblement + scintillement du halo. `UK_CONTROL` : tampon de contrôle qui s'abat. `FRANCE_RETURN` : la lumière revient. `FAMILY_BREAK` : carte chaude type lanterne.
6. **Le signal** : l'indicateur de connexion est une petite balise qui pulse (cyan en ligne, dorée hors ligne) avec un texte positif (« Hors ligne : tout reste disponible »).
7. **Grain** : un très léger bruit (SVG `feTurbulence` en data-URI, opacité ≤ 6 %) sur les fonds, pour la profondeur.

## 6. Mouvement

- Uniquement `transform` et `opacity` (fluide sur téléphone modeste). Durées 200–800 ms, easing `--ease-out`.
- **Une seule animation continue par écran.** Pause quand l'onglet est caché.
- Chaque écran a un moment « wow » mesuré, jamais tout bouge en même temps.
- `@media (prefers-reduced-motion: reduce)` : plus de tremblement, plus de défilement continu, transitions réduites à un fondu.

## 7. Composants partagés (design : Khadije, `src/shared/components/`)

`Button` (primaire doré, secondaire contour) · `Card` (surface + bordure fine) · `Badge` (dont « Projection ») · `ConnectionBeacon` · `SectionTitle` (Instrument Serif) · `PortalRings` · `Icon` (jeu d'icônes SVG maison : grille 24 px, trait 1,5 px, bouts ronds) · `LangSwitch`.
Disponibles après fusion de la PR de Hayaty. **En attendant, utilise uniquement les variables de `tokens.css` et crée tes propres composants dans ton module**, sans copier du CSS d'un autre module.

## 8. Interdits (le « look IA générique »)

- Dégradé violet/rose, ou tout autre dégradé « par défaut ».
- Hero centré suivi d'une grille de 3 cartes identiques.
- Emojis comme icônes. Polices système comme identité visuelle (Inter, Roboto, Arial).
- Ombres grises partout, coins arrondis uniformes sur tout, bordures épaisses.
- Écrans symétriques et plats : préfère l'asymétrie, la superposition, les très grands chiffres, un **point focal unique** par écran.
- Texte « lorem », contenu inventé, ressources externes.
- Halo/flou sur tous les éléments (coût de performance) : un seul focal par écran.

## 9. Contraintes

- Accessibilité : contraste ≥ 4,5:1, focus visible doré (`outline: 2px solid var(--gold-400)`), cibles tactiles ≥ 44 px, clavier complet.
- Poids : polices latin seulement ; pas d'images lourdes (SVG de préférence, images ≤ 150 Ko).
- Responsive : conçu d'abord pour **375 px**, puis agrandi pour ordinateur.

## 10. Méthode pour chaque écran (Claude Code)

1. **Brief d'écran en 3 phrases** (avant de coder) : le concept du jour, le point focal, le moment « wow ». Montre-le à l'utilisateur.
2. Code avec les variables et composants du système, aucune valeur de couleur écrite en dur.
3. **Auto-critique** : relis §8 (interdits) et §9 (contraintes), liste ce que tu corriges.
4. Capture à 375 px et à 1280 px (ou demande à l'utilisateur de les faire) avant la PR.
5. Hayaty valide le rendu à la relecture (une ligne « Design » dans la PR) ; revue visuelle d'équipe de 10 minutes à chaque intégration, **sur téléphone**.

Prompt type pour une tâche d'interface :
```
Lis docs/DESIGN.md en entier. Agis comme un ingénieur en design. Avant de coder l'écran [NOM], écris le brief en 3 phrases (concept, point focal, moment wow) et attends mon accord. Puis implémente avec les variables de tokens.css, vérifie les interdits du §8, et termine par le rapport de CLAUDE.md §11.
```

## 11. Version 2 « Tunnel de lumière » (03/12/2026, Hayaty)

Inspiration : la photo d'un tunnel filmé en pose longue (arches de lumière cyan, traînées dorées). Le tunnel de lumière (`src/shared/components/LightTunnel.tsx`) devient la signature de l'application, à côté du Portail. Critères du défi visés : originalité, clarté des messages, rapidité de compréhension.

| # | Écran | Concept | Point focal | Moment « wow » |
|---|---|---|---|---|
| v2-1 | Page d'entrée (`PortalIntro`) | « Le Wi-Fi devient tunnel » : la coupure de réseau se transforme en voyage. | Un grand symbole Wi-Fi qui émet. | On maintient le bouton : les barres meurent une à une, l'écran grésille, « Plus de réseau. » ; puis les ondes se rallument en or, des piliers tombent jusqu'au sol et elles deviennent les arches du tunnel, dans lequel on plonge (l'année file jusqu'à 2046). |
| v2-2 | Changement de page (`RouteWarp`) | Chaque clic est un petit saut dans le temps. | La page qui arrive, qui monte de la profondeur. | Des traînées de lumière traversent l'écran en 0,45 s. |
| v2-3 | Coupure réseau (`NetworkStage`) | La coupure n'est pas une erreur, c'est le moment où le portail s'allume. | La phrase « Le portail s'allume. » | L'écran s'éteint puis le tunnel s'allume en or ; au retour, une vague cyan et l'état réel de la synchronisation. |
| v2-4 | Barre de traversée (`CrossingBar`) | On sait toujours où on est pendant la traversée. | La navette sur la ligne Folkestone → Calais. | La ligne devient cyan sous la Manche. |
| v2-5 | Navigation (`AppNav`) | 4 portes au lieu de 7 liens : Musée, Traversée, Jeux, Carnet. | La porte ouverte, éclairée en or. | Sur téléphone, la barre est en bas, sous le pouce. |
| v2-6 | Jeux (`#/play`) | Deux portes en arche du tunnel, une par jeu. | La grande arche de la chasse au trésor. | La porte s'éclaire de l'intérieur au survol. |
| v2-7 | Carnet (`#/passport`) | Un tampon par salle, énigme et quiz ; la synchronisation visible. | Le grand compteur de tampons. | Les tampons gagnés « s'abattent » un par un. |
| v2-8 | Frise (`#/timeline`, HA-12) | Une machine à remonter le temps : on tourne un cadran et les années défilent. | L'année en très grand (compteur à rouleaux) et la relique dans sa vitrine. | Après 2026, la relique devient un hologramme cyan pointillé, étiqueté « Projection fictive ». |
| v2-9 | Le musée qui s'éclaire (`#/rooms`, `#/room/:id`, fiche, HA-13) | Le musée est dans la pénombre : chaque fiche ouverte rallume une lumière. | La porte de chaque salle, qui s'éclaire par paliers (1, 2, 4 fiches) jusqu'à « Salle illuminée ». | À la première visite d'une fiche, un rideau de lumière dévoile la relique de bas en haut, puis le halo s'allume. |
| v2-10 | Mode jury (`#/demo` + carte flottante, HA-14) | Une visite guidée montre tout le projet en 3 minutes, sans toucher au Wi-Fi. | La carte en bas de l'écran : l'étape (« 4/13 »), une phrase à lire au jury, Pause / Précédent / Suivant / Quitter. | La ligne de progression se remplit ; la phrase glisse à chaque étape ; la coupure est simulée et toujours affichée « Simulation ». |

Auto-critique (§8, §9) : seules `transform` et `opacity` sont animées ; une animation continue par écran (le tunnel ; sur la page d'entrée, une seule animation continue à la fois (le Wi-Fi qui émet, puis le tunnel)) ; tout est figé avec `prefers-reduced-motion` ; aucune couleur en dur ; le texte de la page d'entrée a un voile sombre derrière lui pour garder le contraste au-dessus des traînées.
