import { createEmitter } from "../../../shared/utils/emitter";
import { playRecipe } from "./soundRecipes";
import type { SoundName, SoundService } from "./soundTypes";

/**
 * Service de sons (ME-8). Règles :
 * - coupé par défaut ; aucun son tant que l'utilisateur ne l'a pas activé ;
 * - l'audio du navigateur n'est créé qu'au clic qui active le son (setEnabled(true)), jamais avant ;
 * - aucun fichier : les sons sont synthétisés (soundRecipes.ts) ;
 * - choix gardé en mémoire ; `load` / `save` permettent de le garder via StorageService
 *   (Preferences.sound) quand le contrat l'aura (demande à Hayaty).
 */

/** Ce qui produit réellement le son (injectable : les tests n'ont pas de carte son). */
export interface SoundEngine {
  /** Crée ou réveille l'audio ; appelé pendant le geste de l'utilisateur. */
  unlock(): void;
  render(name: SoundName): void;
}

export interface SoundServiceOptions {
  engine?: SoundEngine;
  /** Volume maximal (0..1), plafonné à 0,15. */
  volume?: number;
  /** Choix enregistré lors d'une visite précédente (undefined = jamais choisi, donc coupé). */
  load?: () => Promise<boolean | undefined>;
  save?: (on: boolean) => Promise<void> | void;
}

export const MAX_VOLUME = 0.15;

type AudioContextClass = new () => AudioContext;

function findAudioContext(): AudioContextClass | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioContextClass; webkitAudioContext?: AudioContextClass };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Moteur réel : un seul AudioContext, créé au premier geste, réveillé s'il a été suspendu. */
export function createWebAudioEngine(volume: number): SoundEngine {
  let ctx: AudioContext | null = null;
  const engine: SoundEngine = {
    unlock() {
      try {
        if (!ctx) {
          const Ctor = findAudioContext();
          if (!Ctor) return; // navigateur sans Web Audio : on reste silencieux
          ctx = new Ctor();
        }
        if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
      } catch {
        ctx = null;
      }
    },
    render(name) {
      if (!ctx) engine.unlock();
      if (!ctx) return;
      try {
        playRecipe(ctx, name, volume);
      } catch {
        // Un son raté ne doit jamais casser le jeu.
      }
    },
  };
  return engine;
}

export function createSoundService(options: SoundServiceOptions = {}): SoundService & { ready: Promise<void> } {
  const volume = Math.min(MAX_VOLUME, Math.max(0, options.volume ?? MAX_VOLUME));
  const engine = options.engine ?? createWebAudioEngine(volume);
  const emitter = createEmitter<boolean>();
  let enabled = false;
  let touched = false; // un choix fait pendant le chargement l'emporte sur l'ancien

  const ready = (options.load?.() ?? Promise.resolve(undefined))
    .then((saved) => {
      if (touched || saved !== true) return;
      // Choix d'une visite précédente : on le reprend, mais l'audio ne sera créé qu'au premier son
      // (déclenché par une action de l'utilisateur dans un jeu).
      enabled = true;
      emitter.emit(enabled);
    })
    .catch(() => undefined);

  return {
    ready,
    isEnabled: () => enabled,
    setEnabled(on) {
      touched = true;
      if (on) engine.unlock();
      if (on === enabled) return;
      enabled = on;
      emitter.emit(enabled);
      void Promise.resolve(options.save?.(on)).catch(() => undefined);
    },
    play(name) {
      if (!enabled) return;
      engine.render(name);
    },
    subscribe: emitter.subscribe,
  };
}
