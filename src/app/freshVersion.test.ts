import { describe, expect, it } from "vitest";
import { FRESH_RELOAD_WINDOW_MS, shouldReloadForFreshVersion } from "./freshVersion";

const base = { hadController: true, onIntro: false, sinceLoadMs: 60_000, alreadyReloaded: false };

describe("version fraîche après une mise à jour (HA-16)", () => {
  it("recharge pendant la page d'entrée", () => {
    expect(shouldReloadForFreshVersion({ ...base, onIntro: true })).toBe(true);
  });

  it("recharge dans les premières secondes, même après l'entrée", () => {
    expect(shouldReloadForFreshVersion({ ...base, sinceLoadMs: FRESH_RELOAD_WINDOW_MS - 1 })).toBe(true);
  });

  it("ne coupe jamais une visite ou une partie en cours", () => {
    expect(shouldReloadForFreshVersion(base)).toBe(false);
  });

  it("ne recharge pas à la première visite (le Service Worker s'installe pour la première fois)", () => {
    expect(shouldReloadForFreshVersion({ ...base, hadController: false, onIntro: true })).toBe(false);
  });

  it("ne recharge qu'une fois", () => {
    expect(shouldReloadForFreshVersion({ ...base, onIntro: true, alreadyReloaded: true })).toBe(false);
  });
});
