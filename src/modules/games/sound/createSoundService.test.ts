import { describe, expect, it, vi } from "vitest";
import { createSoundService, MAX_VOLUME, type SoundEngine } from "./createSoundService";

function fakeEngine() {
  const played: string[] = [];
  const engine: SoundEngine & { unlocks: number } = {
    unlocks: 0,
    unlock() {
      engine.unlocks += 1;
    },
    render(name) {
      played.push(name);
    },
  };
  return { engine, played };
}

describe("createSoundService (ME-8)", () => {
  it("coupé par défaut : aucun son, et l'audio n'est pas créé", () => {
    const { engine, played } = fakeEngine();
    const sound = createSoundService({ engine });
    expect(sound.isEnabled()).toBe(false);
    sound.play("portal");
    sound.play("correct");
    expect(played).toEqual([]);
    expect(engine.unlocks).toBe(0);
  });

  it("activer (au clic) débloque l'audio, prévient les abonnés et laisse jouer", () => {
    const { engine, played } = fakeEngine();
    const sound = createSoundService({ engine });
    const seen: boolean[] = [];
    sound.subscribe((on) => seen.push(on));
    sound.setEnabled(true);
    expect(engine.unlocks).toBe(1);
    expect(seen).toEqual([true]);
    sound.play("correct");
    sound.play("wrong");
    expect(played).toEqual(["correct", "wrong"]);
  });

  it("couper arrête tout ; refaire le même choix ne prévient pas deux fois", () => {
    const { engine, played } = fakeEngine();
    const sound = createSoundService({ engine });
    const seen: boolean[] = [];
    sound.subscribe((on) => seen.push(on));
    sound.setEnabled(true);
    sound.setEnabled(true);
    sound.setEnabled(false);
    sound.setEnabled(false);
    sound.play("tunnel");
    expect(seen).toEqual([true, false]);
    expect(played).toEqual([]);
  });

  it("le choix est enregistré via save, et repris via load", async () => {
    const save = vi.fn();
    const first = createSoundService({ engine: fakeEngine().engine, save });
    first.setEnabled(true);
    expect(save).toHaveBeenCalledWith(true);

    const { engine, played } = fakeEngine();
    const second = createSoundService({ engine, load: async () => true });
    await second.ready;
    expect(second.isEnabled()).toBe(true);
    expect(engine.unlocks).toBe(0); // rien n'est créé avant un son déclenché par l'utilisateur
    second.play("correct");
    expect(played).toEqual(["correct"]);
  });

  it("un choix fait pendant le chargement l'emporte ; un stockage en panne laisse le son coupé", async () => {
    let resolve: (v: boolean) => void = () => undefined;
    const sound = createSoundService({ engine: fakeEngine().engine, load: () => new Promise((r) => (resolve = r)) });
    sound.setEnabled(false);
    resolve(true);
    await sound.ready;
    expect(sound.isEnabled()).toBe(false);

    const broken = createSoundService({ engine: fakeEngine().engine, load: () => Promise.reject(new Error("idb")) });
    await broken.ready;
    expect(broken.isEnabled()).toBe(false);
  });

  it("sans Web Audio (Node, vieux navigateur) : aucun plantage", () => {
    const sound = createSoundService();
    sound.setEnabled(true);
    expect(() => sound.play("portal")).not.toThrow();
    expect(MAX_VOLUME).toBeLessThanOrEqual(0.15);
  });
});
