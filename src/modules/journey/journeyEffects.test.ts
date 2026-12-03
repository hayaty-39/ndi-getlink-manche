import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JourneyEventType } from "../../shared/contracts";
import { createLanguageService } from "../../shared/i18n";
import { createMockNetwork } from "../../shared/mocks";
import { createJourneyController } from "./createJourneyController";
import { ROUGH_SEA_MS, type EffectsDocument } from "./journeyEffects";

function setup() {
  const doc: EffectsDocument = { documentElement: { dataset: {} } };
  const language = createLanguageService({ doc: null });
  const controller = createJourneyController(
    { language, network: createMockNetwork() },
    { durationMs: 100_000, doc },
  );
  const data = doc.documentElement.dataset;
  return { controller, language, data };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("effets des 5 événements", () => {
  it("ROUGH_SEA : tremblement temporaire, puis retiré", () => {
    const { controller, data } = setup();
    controller.trigger("ROUGH_SEA");
    expect(data.journeyFx).toBe("rough-sea");
    vi.advanceTimersByTime(ROUGH_SEA_MS);
    expect(data.journeyFx).toBeUndefined();
  });

  it("ROUGH_SEA répété : le tremblement repart pour une durée complète", () => {
    const { controller, data } = setup();
    controller.trigger("ROUGH_SEA");
    vi.advanceTimersByTime(ROUGH_SEA_MS - 100);
    controller.trigger("ROUGH_SEA");
    vi.advanceTimersByTime(500);
    expect(data.journeyFx).toBe("rough-sea");
  });

  it("TUNNEL_ENTRY : thème sombre", () => {
    const { controller, data } = setup();
    controller.trigger("TUNNEL_ENTRY");
    expect(data.theme).toBe("dark");
  });

  it("UK_CONTROL : anglais ; FRANCE_RETURN : français et retour au thème clair", () => {
    const { controller, language, data } = setup();
    controller.trigger("TUNNEL_ENTRY");
    controller.trigger("UK_CONTROL");
    expect(language.getLang()).toBe("en");
    controller.trigger("FRANCE_RETURN");
    expect(language.getLang()).toBe("fr");
    expect(data.theme).toBeUndefined();
  });

  it("FAMILY_BREAK : aucun effet global (ni langue, ni thème)", () => {
    const { controller, language, data } = setup();
    controller.trigger("FAMILY_BREAK");
    expect(language.getLang()).toBe("fr");
    expect(data).toEqual({});
  });

  it("l'effet est déjà appliqué quand onEvent est appelé", () => {
    const { controller, language } = setup();
    let seen = "";
    controller.onEvent(() => {
      seen = language.getLang();
    });
    controller.trigger("UK_CONTROL");
    expect(seen).toBe("en");
  });

  it("reset() rend le thème clair et coupe le tremblement", () => {
    const { controller, data } = setup();
    controller.trigger("TUNNEL_ENTRY");
    controller.trigger("ROUGH_SEA");
    controller.reset();
    expect(data).toEqual({});
  });

  it("en automatique, les effets suivent la séquence complète", () => {
    const { controller, language, data } = setup();
    const seen: Array<[JourneyEventType, string, string | undefined]> = [];
    controller.onEvent((e) => seen.push([e.type, language.getLang(), data.theme]));
    controller.start();
    vi.advanceTimersByTime(101_000);
    expect(seen).toEqual([
      ["ROUGH_SEA", "fr", undefined],
      ["TUNNEL_ENTRY", "fr", "dark"],
      ["UK_CONTROL", "en", "dark"],
      ["FRANCE_RETURN", "fr", undefined],
      ["FAMILY_BREAK", "fr", undefined],
    ]);
  });
});

describe("départ de la traversée", () => {
  it("start() efface un thème sombre laissé par la démo avant le départ", () => {
    const { controller, data } = setup();
    controller.trigger("TUNNEL_ENTRY");
    expect(data.theme).toBe("dark");
    controller.start();
    expect(data.theme).toBeUndefined();
    // Le tunnel arrive ensuite normalement à 30 % de la traversée.
    vi.advanceTimersByTime(30_000);
    expect(data.theme).toBe("dark");
  });
});
