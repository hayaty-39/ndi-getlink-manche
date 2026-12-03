import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { AppServices } from "../shared/contracts";
import { useConnection, usePageHidden, useReducedMotion } from "./hooks";
import { LightTunnel } from "../shared/components";
import "./PortalIntro.css";

/** Temps d'appui pour « couper le réseau ». */
const HOLD_MS = 1400;
/** Un appui plus court qu'un tap : on termine tout seul (souris, tactile, clavier : tout le monde y arrive). */
const TAP_MS = 250;
/** Durée des scènes, en ms. */
const CUT_MS = 1300;
const ARCH_MS = 1700;
const WARP_MS = 900;
const COUNT_MS = 1600;
const YEAR_FROM = 2006;
const YEAR_TO = 2046;

/** Les 3 ondes du Wi-Fi (rayon) : de l'intérieur vers l'extérieur. Elles meurent de l'extérieur vers l'intérieur. */
const WAVES = [46, 86, 126] as const;
const CX = 120;
const CY = 176;
const K = Math.SQRT1_2;

type Phase = "signal" | "cut" | "arches" | "tunnel" | "warp";

/** Onde du Wi-Fi : arc de 90° ouvert vers le haut. */
const wavePath = (r: number) => `M${CX - r * K} ${CY - r * K}A${r} ${r} 0 0 1 ${CX + r * K} ${CY - r * K}`;

/** Compteur d'années 2006 → 2046, lancé quand `run` passe à true. */
function useYearCounter(run: boolean, reduced: boolean): number {
  const [year, setYear] = useState(YEAR_FROM);
  useEffect(() => {
    if (!run) return;
    if (reduced) {
      setYear(YEAR_TO);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / COUNT_MS);
      setYear(Math.round(YEAR_FROM + (YEAR_TO - YEAR_FROM) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, reduced]);
  return year;
}

/**
 * Appui long qui remplit une jauge (0 → 1). Relâché trop tôt : la jauge redescend.
 * Un simple tap, Entrée ou Espace : la jauge se remplit toute seule.
 */
function useHold(onFull: () => void, enabled: boolean) {
  const [progress, setProgress] = useState(0);
  const state = useRef({ holding: false, auto: false, downAt: 0, value: 0, last: 0, done: false });
  const frame = useRef(0);

  const loop = useCallback(
    (now: number) => {
      const s = state.current;
      const dt = s.last ? now - s.last : 16;
      s.last = now;
      if (s.holding || s.auto) s.value = Math.min(1, s.value + dt / HOLD_MS);
      else s.value = Math.max(0, s.value - dt / 500);
      setProgress(s.value);
      if (s.value >= 1 && !s.done) {
        s.done = true;
        onFull();
        return;
      }
      if (s.value > 0 || s.holding || s.auto) frame.current = requestAnimationFrame(loop);
      else s.last = 0;
    },
    [onFull],
  );

  const kick = () => {
    cancelAnimationFrame(frame.current);
    state.current.last = 0;
    frame.current = requestAnimationFrame(loop);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const press = () => {
    if (!enabled || state.current.done) return;
    state.current.holding = true;
    state.current.downAt = performance.now();
    kick();
  };
  const release = () => {
    const s = state.current;
    if (!s.holding) return;
    s.holding = false;
    if (performance.now() - s.downAt < TAP_MS) s.auto = true;
  };
  const auto = () => {
    if (!enabled || state.current.done) return;
    state.current.auto = true;
    kick();
  };
  return { progress, press, release, auto };
}

export interface PortalIntroProps {
  services: AppServices;
  /** Appelé à la fin du saut : l'application est révélée. */
  onEnter(): void;
}

/**
 * Page d'entrée (brief v2-1, version « le Wi-Fi devient tunnel ») :
 * 1. Un grand symbole Wi-Fi émet. On maintient le bouton : les barres meurent une à une, l'écran grésille.
 * 2. « Plus de réseau. » Les ondes se rallument en or, des piliers tombent jusqu'au sol : ce sont les arches du tunnel.
 * 3. On plonge dans le tunnel de lumière ; l'année file jusqu'à 2046 ; « Entrer dans le musée ».
 * C'est une mise en scène : la vraie connexion n'est pas coupée (le texte final dit l'état réel).
 */
export function PortalIntro({ services, onEnter }: PortalIntroProps) {
  const { t } = services.language;
  const reduced = useReducedMotion();
  const hidden = usePageHidden();
  const connection = useConnection(services);
  const [phase, setPhase] = useState<Phase>("signal");
  const year = useYearCounter(phase === "tunnel" || phase === "warp", reduced);
  const holdRef = useRef<HTMLButtonElement>(null);
  const enterRef = useRef<HTMLButtonElement>(null);

  const onFull = useCallback(() => setPhase("cut"), []);
  const hold = useHold(onFull, phase === "signal");

  // Enchaînement automatique des scènes après la coupure.
  useEffect(() => {
    const speed = reduced ? 0.15 : 1;
    let id = 0;
    if (phase === "cut") id = window.setTimeout(() => setPhase("arches"), CUT_MS * speed);
    else if (phase === "arches") id = window.setTimeout(() => setPhase("tunnel"), ARCH_MS * speed);
    else if (phase === "warp") id = window.setTimeout(onEnter, WARP_MS * speed);
    return () => window.clearTimeout(id);
  }, [phase, reduced, onEnter]);

  useEffect(() => {
    if (phase === "signal") holdRef.current?.focus();
    if (phase === "tunnel") enterRef.current?.focus();
  }, [phase]);

  // Échap : passer directement au musée.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onEnter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEnter]);

  const bars = phase === "signal" ? 3 - Math.floor(hold.progress * 3 + 0.0001) : 0;
  const signalKey = `app.intro.signal${Math.max(0, bars)}`;
  const inTunnel = phase === "tunnel" || phase === "warp";

  return (
    <div
      className="intro"
      data-phase={phase}
      data-glitch={phase === "signal" && hold.progress > 0.45 ? "true" : "false"}
      style={{ "--hold": hold.progress } as CSSProperties}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
    >
      {/* Le tunnel n'existe qu'après la coupure : il s'allume pendant la scène des arches. */}
      {phase !== "signal" && phase !== "cut" && (
        <LightTunnel
          tone={phase === "arches" ? "gold" : "cyan"}
          speed={reduced ? "still" : phase === "warp" ? "warp" : "cruise"}
          paused={hidden}
          className="intro__tunnel"
        />
      )}

      <header className="intro__top">
        <span className="intro__brand">
          Time Portal <b>2046</b>
        </span>
        <span className="intro__signal" data-bars={Math.max(0, bars)} role="status">
          <span className="intro__signal-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {t(signalKey)}
        </span>
      </header>

      {/* ---------- Le symbole : Wi-Fi puis arches du tunnel ---------- */}
      <svg className="intro__wifi" viewBox="0 0 240 200" aria-hidden="true" focusable="false">
        <line className="intro__rail" x1="0" y1={CY + 12} x2="240" y2={CY + 12} />
        {WAVES.map((r, i) => {
          const lit = phase === "signal" ? bars > i : phase !== "cut";
          return (
            <g key={r} className="intro__wave" data-lit={lit ? "true" : "false"} style={{ "--w": i } as CSSProperties}>
              <path className="intro__arc" d={wavePath(r)} />
              {/* Piliers : ils « tombent » des bouts de l'onde jusqu'au sol pour en faire une arche. */}
              <line className="intro__pillar" x1={CX - r * K} y1={CY - r * K} x2={CX - r * K} y2={CY + 12} />
              <line className="intro__pillar" x1={CX + r * K} y1={CY - r * K} x2={CX + r * K} y2={CY + 12} />
            </g>
          );
        })}
        <circle className="intro__dot" cx={CX} cy={CY} r="10" />
      </svg>

      <div className="intro__scan" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      {/* ---------- Scène 1 : le signal ---------- */}
      {phase === "signal" && (
        <div className="intro__panel intro__panel--signal">
          <h1 id="intro-title" className="intro__title">
            {t("app.intro.q")}
          </h1>
          <p className="intro__lead">{t("app.intro.lead")}</p>
          <button
            ref={holdRef}
            type="button"
            className="intro__hold"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              hold.press();
            }}
            onPointerUp={hold.release}
            onPointerCancel={hold.release}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                hold.auto();
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <svg className="intro__gauge" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
              <circle cx="32" cy="32" r="29" />
              <circle className="intro__gauge-fill" cx="32" cy="32" r="29" pathLength="1" />
            </svg>
            <span className="intro__hold-label">{t("app.intro.hold")}</span>
          </button>
          <p className="intro__hint">{t("app.intro.hint")}</p>
        </div>
      )}

      {/* ---------- Scène 2 : la coupure, puis le portail ---------- */}
      {(phase === "cut" || phase === "arches") && (
        <p className="intro__say" role="status" key={phase}>
          {phase === "cut" ? t("app.intro.cut") : t("app.intro.lit")}
        </p>
      )}

      {/* ---------- Scène 3 : dans le tunnel ---------- */}
      {inTunnel && (
        <>
          <p className="intro__year" aria-hidden="true">
            {year}
          </p>
          <div className="intro__panel intro__panel--tunnel">
            <h1 id="intro-title" className="intro__title">
              {t("app.intro.welcome")}
            </h1>
            <p className="intro__lead">{t("app.intro.promise")}</p>
            {connection === "offline" && <p className="intro__real">{t("app.intro.realOffline")}</p>}
            <button
              ref={enterRef}
              type="button"
              className="intro__enter"
              onClick={() => setPhase("warp")}
              disabled={phase === "warp"}
            >
              {t("app.intro.enter")}
              <span aria-hidden="true"> →</span>
            </button>
          </div>
        </>
      )}

      <div className="intro__flash" aria-hidden="true" />
    </div>
  );
}
