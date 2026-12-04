/**
 * Mémoire du musée (« Fête dans le tunnel », jeux à deux) — brief validé par Meymate :
 * concept : une salle de jeux à deux dans le tunnel de lumière, téléphone posé à plat entre les joueurs ;
 * point focal : la grille de 16 cartes au centre et, à chaque bout de l'écran, le côté de chaque joueur (Or / Cyan) ;
 * moment « wow » : à la fin, la lumière de l'équipe gagnante traverse tout l'écran et son score s'allume.
 * Règles : chacun son tour retourne 2 cartes ; une paire = 1 point et on rejoue ; sinon les cartes se retournent
 * après 1,1 s et c'est à l'autre. Les cartes sont les reliques du musée (titre, année, source) ; les projections
 * portent l'étiquette « Projection fictive ».
 * Fin de partie : un score par joueur (game "party"), enregistré uniquement via StorageService ;
 * un échec d'enregistrement est affiché, jamais caché.
 */
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import type { Lang, MuseumObject } from "../../shared/contracts";
import { Badge, Button } from "../../shared/components";
import type { GameServices } from "./sound/soundTypes";
import { ensureGamesMessages } from "./games.messages";
import { pluralKey } from "./quizLogic";
import {
  createMemoryDeck,
  createMemoryGame,
  flip,
  isFaceUp,
  memoryScoreEntries,
  memoryWinner,
  moveEvent,
  moveFocus,
  otherPlayer,
  settle,
  type FoundPair,
  type MemoryPlayer,
  type MemoryState,
} from "./memoryLogic";
import "./MemoryGame.css";

export interface MemoryGameProps {
  services: GameServices;
  /** Retour à l'accueil « Fête dans le tunnel ». */
  onExit(): void;
}

type T = (key: string, vars?: Record<string, string | number>) => string;

const COLUMNS = 4;
const PLAYERS: readonly MemoryPlayer[] = [0, 1];
const NAV_KEYS = new Set(["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"]);

export function MemoryGame({ services, onExit }: MemoryGameProps) {
  const { language, sound, storage } = services;
  ensureGamesMessages(language);
  const lang = useSyncExternalStore(language.subscribe, language.getLang, language.getLang);
  const t: T = (key, vars) => language.t(`games.${key}`, vars);
  const playerName = (p: MemoryPlayer) => t(`party.player.${p}`);

  const firstPlayer = useRef<MemoryPlayer>(0);
  const [game, setGame] = useState<MemoryState>(() => createMemoryGame(createMemoryDeck(), firstPlayer.current));
  const [focus, setFocus] = useState(0);
  const [announce, setAnnounce] = useState("");
  const [saveError, setSaveError] = useState(false);
  const startedAt = useRef(Date.now());
  /** Grille dont les scores ont déjà été enregistrés (une seule fois par partie). */
  const savedCards = useRef<MemoryState["cards"] | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const finished = game.phase === "finished";

  // Titre focalisé à l'arrivée, à chaque nouvelle partie et sur l'écran de fin (qui annonce le vainqueur).
  useEffect(() => {
    headingRef.current?.focus();
  }, [game.cards, finished]);

  // Deux cartes différentes : elles restent visibles MISMATCH_MS, puis se retournent et l'autre joueur joue.
  useEffect(() => {
    if (game.phase !== "mismatch" || game.hideAt === null) return;
    const id = window.setTimeout(
      () => setGame((g) => (g.hideAt === null ? g : settle(g, g.hideAt))),
      Math.max(0, game.hideAt - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [game.phase, game.hideAt]);

  // Son (ME-8) et annonce pour les lecteurs d'écran, d'après ce que le dernier coup a produit.
  const previous = useRef(game);
  useEffect(() => {
    const event = moveEvent(previous.current, game);
    previous.current = game;
    if (!event) return;
    const title = event.object.title[lang];
    const year = event.object.year;
    if (event.kind === "flip") {
      setAnnounce(withProjection(t("memory.cardShown", { n: event.index + 1, title, year }), event.object, t));
    } else if (event.kind === "pair") {
      sound?.play("correct");
      const pair = t("memory.announcePair", { player: playerName(event.by), title, year });
      setAnnounce(event.object.isProjection ? `${pair} ${t("memory.projection")}.` : pair);
    } else {
      sound?.play("wrong");
      const shown = withProjection(t("memory.cardShown", { n: event.index + 1, title, year }), event.object, t);
      setAnnounce(`${shown}. ${t("memory.announceMiss", { player: playerName(event.next) })}`);
    }
    // t et playerName ne dépendent que de language (stable) : lang suffit dans les dépendances.
  }, [game, lang, sound]);

  // Fin de partie : un score par joueur, uniquement via StorageService ; un échec est signalé, jamais caché.
  useEffect(() => {
    if (game.phase !== "finished" || savedCards.current === game.cards) return;
    savedCards.current = game.cards;
    const entries = memoryScoreEntries(game, {
      labels: [t("memory.scoreLabel", { player: playerName(0) }), t("memory.scoreLabel", { player: playerName(1) })],
      durationMs: Date.now() - startedAt.current,
      lang,
      createdAt: Date.now(),
      newId: () => crypto.randomUUID(),
    });
    for (const entry of entries) void storage.addScore(entry).catch(() => setSaveError(true));
    // t et playerName ne dépendent que de language (stable) ; la garde savedCards empêche tout double enregistrement.
  }, [game, lang, storage]);

  const onFlip = (index: number) => {
    setFocus(index);
    setGame((g) => flip(g, index, Date.now()));
  };

  // Flèches, Début et Fin déplacent le focus dans la grille ; Entrée et Espace retournent la carte (bouton natif).
  const onCardKey = (index: number, e: KeyboardEvent<HTMLButtonElement>) => {
    if (!NAV_KEYS.has(e.key)) return;
    const next = moveFocus(index, e.key, COLUMNS, game.cards.length);
    e.preventDefault();
    setFocus(next);
    cardRefs.current[next]?.focus();
  };

  /** Nouvelle partie : nouveau tirage, et l'autre joueur commence. */
  const replay = () => {
    firstPlayer.current = otherPlayer(firstPlayer.current);
    startedAt.current = Date.now();
    setSaveError(false);
    setFocus(0);
    setAnnounce(t("memory.announceTurn", { player: playerName(firstPlayer.current) }));
    setGame(createMemoryGame(createMemoryDeck(), firstPlayer.current));
  };

  const live = (
    <p className="ui-visually-hidden" aria-live="polite">
      {announce}
    </p>
  );

  /* ---------- Fin de partie ---------- */
  if (finished) {
    const w = memoryWinner(game);
    return (
      <div className="gm-memory gm-memory--result" data-winner={w ?? "tie"}>
        {w !== null && w !== "tie" && <span className="gm-memory__sweep" data-player={w} aria-hidden="true" />}
        {saveError && (
          <p className="gm-memory__error" role="alert">
            {t("saveError")}
          </p>
        )}
        <div className="gm-memory__result">
          <div className="gm-memory__result-head">
            <p className="gm-memory__eyebrow">{t("memory.resultEyebrow")}</p>
            <h1 className="gm-memory__title" ref={headingRef} tabIndex={-1}>
              {w === 0 || w === 1 ? t("memory.winner", { player: playerName(w) }) : t("memory.tie")}
            </h1>
          </div>
          <p className="gm-memory__final">
            {PLAYERS.map((p) => (
              <span key={p} className="gm-memory__final-side" data-player={p} data-won={w === p ? "true" : undefined}>
                <span className="gm-memory__final-name">{playerName(p)}</span>
                <span className="gm-memory__final-value" aria-hidden="true">
                  {game.scores[p]}
                </span>
                <span className="ui-visually-hidden">
                  {t(`memory.pairs.${pluralKey(lang, game.scores[p])}`, { n: game.scores[p] })}
                </span>
              </span>
            ))}
          </p>
          <div className="gm-memory__actions">
            <Button variant="secondary" onClick={replay}>
              {t("memory.replay")}
            </Button>
            <Button onClick={onExit} icon="arrow-left" iconPosition="start">
              {t("memory.back")}
            </Button>
          </div>
          <section className="gm-memory__recap" aria-labelledby="gm-memory-recap-title">
            <h2 className="gm-memory__recap-title" id="gm-memory-recap-title">
              {t("memory.recapTitle")}
            </h2>
            <ol className="gm-memory__recap-list">
              {game.found.map((pair) => (
                <RecapItem key={pair.objectId} pair={pair} game={game} lang={lang} t={t} />
              ))}
            </ol>
          </section>
        </div>
        {live}
      </div>
    );
  }

  /* ---------- Partie : un côté par joueur, la grille au milieu ---------- */
  return (
    <div className="gm-memory gm-memory--play" data-phase={game.phase}>
      <header className="gm-memory__header">
        <Button variant="ghost" icon="arrow-left" iconPosition="start" onClick={onExit}>
          {t("memory.back")}
        </Button>
        <h1 className="gm-memory__heading" ref={headingRef} tabIndex={-1}>
          {t("party.memory.title")}
        </h1>
      </header>

      <div className="gm-memory__table">
        {PLAYERS.map((p) => (
          <Side key={p} player={p} game={game} lang={lang} t={t} />
        ))}

        <div className="gm-memory__board" role="group" aria-label={t("memory.boardLabel")}>
          {game.cards.map((card, i) => {
            const owner = game.owner[i] ?? null;
            const shown = isFaceUp(game, i);
            const state = owner !== null ? "owned" : shown ? "shown" : "hidden";
            return (
              <button
                key={card.key}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                type="button"
                className="gm-memory__card"
                data-state={state}
                data-player={owner ?? undefined}
                data-projection={card.object.isProjection ? "true" : undefined}
                data-miss={game.phase === "mismatch" && shown && owner === null ? "true" : undefined}
                tabIndex={i === focus ? 0 : -1}
                aria-label={cardLabel(game, i, lang, t)}
                aria-disabled={shown ? true : undefined}
                onClick={() => onFlip(i)}
                onKeyDown={(e) => onCardKey(i, e)}
                onFocus={() => setFocus(i)}
              >
                <span className="gm-memory__face gm-memory__back" aria-hidden="true" />
                <span className="gm-memory__face gm-memory__front" aria-hidden="true">
                  <RelicIcon object={card.object} />
                  <span className="gm-memory__year">{card.object.year}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {live}
    </div>
  );
}

interface SideProps {
  player: MemoryPlayer;
  game: MemoryState;
  lang: Lang;
  t: T;
}

/**
 * Le côté d'un joueur (à son bout de l'écran, à l'endroit pour lui) : son score, à qui c'est le tour,
 * les cartes qu'il vient de retourner, puis la dernière paire qu'il a trouvée avec sa source.
 */
function Side({ player, game, lang, t }: SideProps) {
  const active = game.turn === player;
  const name = t(`party.player.${player}`);
  const score = game.scores[player];
  const flipped = active ? game.flipped.map((i) => game.cards[i]?.object).filter(isObject) : [];
  const mine = [...game.found].reverse().find((f) => f.by === player);
  const pair = mine ? objectOf(game, mine.objectId) : undefined;

  return (
    <section
      className="gm-memory__side"
      data-player={player}
      data-active={active ? "true" : undefined}
      aria-label={name}
    >
      <div className="gm-memory__side-inner">
        <p className="gm-memory__who">
          <span className="gm-memory__name">{name}</span>
          <span className="gm-memory__score" aria-hidden="true" key={`s${score}`}>
            {score}
          </span>
          <span className="ui-visually-hidden">{t(`memory.pairs.${pluralKey(lang, score)}`, { n: score })}</span>
        </p>
        <p className="gm-memory__status">
          {active ? t("memory.yourTurn") : t("memory.wait", { player: t(`party.player.${otherPlayer(player)}`) })}
        </p>
        {flipped.length > 0 ? (
          <ul className="gm-memory__flipped">
            {flipped.map((o, i) => (
              <li key={`${o.id}-${i}`}>
                <span className="gm-memory__flipped-title">
                  {o.title[lang]} ({o.year})
                </span>
                {o.isProjection && <Badge variant="projection">{t("memory.projection")}</Badge>}
              </li>
            ))}
          </ul>
        ) : pair ? (
          <div className="gm-memory__pair" key={pair.id}>
            <p className="gm-memory__pair-title">{t("memory.found", { title: pair.title[lang], year: pair.year })}</p>
            <ObjectSource object={pair} t={t} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function RecapItem({ pair, game, lang, t }: { pair: FoundPair; game: MemoryState; lang: Lang; t: T }) {
  const o = objectOf(game, pair.objectId);
  if (!o) return null;
  return (
    <li className="gm-memory__recap-item" data-player={pair.by}>
      <RelicIcon object={o} />
      <div className="gm-memory__recap-text">
        <p className="gm-memory__recap-name">
          {o.title[lang]} ({o.year})
        </p>
        <p className="gm-memory__recap-by">{t("memory.foundBy", { player: t(`party.player.${pair.by}`) })}</p>
        <ObjectSource object={o} t={t} />
      </div>
    </li>
  );
}

/** Une projection porte toujours l'étiquette ; un fait réel affiche sa source. */
function ObjectSource({ object, t }: { object: MuseumObject; t: T }) {
  if (object.isProjection) return <Badge variant="projection">{t("memory.projection")}</Badge>;
  if (!object.source) return null;
  return (
    <p className="gm-memory__source">
      <span className="gm-memory__source-label">{t("memory.source")}</span> {object.source}
    </p>
  );
}

/** Icône d'une relique (fichier SVG local du musée), colorée par masque CSS avec les variables du thème. */
function RelicIcon({ object }: { object: MuseumObject }) {
  return (
    <span
      className="gm-memory__icon"
      style={{ "--gm-icon": `url("${object.imageSrc}")` } as CSSProperties}
      aria-hidden="true"
    />
  );
}

function cardLabel(game: MemoryState, index: number, lang: Lang, t: T): string {
  const card = game.cards[index];
  if (!card) return "";
  const n = index + 1;
  const o = card.object;
  const owner = game.owner[index] ?? null;
  if (owner !== null) {
    return withProjection(
      t("memory.cardOwned", { n, title: o.title[lang], year: o.year, player: t(`party.player.${owner}`) }),
      o,
      t,
    );
  }
  if (game.flipped.includes(index)) return withProjection(t("memory.cardShown", { n, title: o.title[lang], year: o.year }), o, t);
  return t("memory.cardHidden", { n });
}

function withProjection(text: string, object: MuseumObject, t: T): string {
  return object.isProjection ? `${text}, ${t("memory.projection")}` : text;
}

function objectOf(game: MemoryState, objectId: string): MuseumObject | undefined {
  return game.cards.find((c) => c.object.id === objectId)?.object;
}

function isObject(o: MuseumObject | undefined): o is MuseumObject {
  return o !== undefined;
}
