import type { SoundName } from "./soundTypes";

/**
 * Recettes Web Audio (ME-8) : tout est synthétisé, aucun fichier, aucune ressource externe.
 * Sons courts et doux ; `peak` est le volume maximal (le service le plafonne).
 */

type Wave = OscillatorType;

/** Enveloppe douce : montée rapide, extinction exponentielle (pas de clic audible). */
function envelope(gain: GainNode, start: number, peak: number, attack: number, release: number) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
}

function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  o: { wave: Wave; from: number; to?: number; start: number; attack: number; release: number; peak: number },
) {
  const osc = ctx.createOscillator();
  osc.type = o.wave;
  osc.frequency.setValueAtTime(o.from, o.start);
  if (o.to !== undefined && o.to !== o.from) {
    osc.frequency.exponentialRampToValueAtTime(o.to, o.start + o.attack + o.release);
  }
  const gain = ctx.createGain();
  envelope(gain, o.start, o.peak, o.attack, o.release);
  osc.connect(gain).connect(out);
  osc.start(o.start);
  osc.stop(o.start + o.attack + o.release + 0.05);
}

/** Bruit « brun » (grave, doux) pour le grondement du tunnel. */
function brownNoise(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

export function playRecipe(ctx: BaseAudioContext, name: SoundName, peak: number): void {
  const now = ctx.currentTime + 0.01;
  const out = ctx.destination;
  switch (name) {
    case "portal":
      // Carillon du portail : une note qui monte doucement, et sa quinte en écho.
      tone(ctx, out, { wave: "sine", from: 330, to: 880, start: now, attack: 0.04, release: 0.36, peak });
      tone(ctx, out, { wave: "triangle", from: 495, to: 1320, start: now + 0.06, attack: 0.04, release: 0.3, peak: peak * 0.35 });
      return;
    case "correct":
      // Deux notes qui montent (sol, puis do).
      tone(ctx, out, { wave: "triangle", from: 784, start: now, attack: 0.01, release: 0.16, peak });
      tone(ctx, out, { wave: "triangle", from: 1047, start: now + 0.11, attack: 0.01, release: 0.2, peak });
      return;
    case "wrong": {
      // Une note grave qui descend, adoucie par un filtre.
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      filter.connect(out);
      tone(ctx, filter, { wave: "triangle", from: 220, to: 150, start: now, attack: 0.01, release: 0.2, peak: peak * 0.8 });
      return;
    }
    case "tunnel": {
      // Grondement : bruit grave filtré qui monte puis s'éteint, avec une basse très douce dessous.
      const source = ctx.createBufferSource();
      source.buffer = brownNoise(ctx, 1.8);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 140;
      const gain = ctx.createGain();
      envelope(gain, now, peak, 0.6, 1.0);
      source.connect(filter).connect(gain).connect(out);
      source.start(now);
      source.stop(now + 1.7);
      tone(ctx, out, { wave: "sine", from: 55, to: 48, start: now, attack: 0.6, release: 1.0, peak: peak * 0.6 });
      return;
    }
  }
}
