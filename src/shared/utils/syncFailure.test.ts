import { describe, expect, it } from "vitest";
import { syncFailureVisible } from "./syncFailure";

describe("message d'échec de synchronisation (Carnet, T-14)", () => {
  it("s'affiche quand l'envoi a échoué et que la file attend", () => {
    expect(syncFailureVisible({ pending: 3, syncing: false, lastError: "HTTP 500" })).toBe(true);
    expect(syncFailureVisible({ pending: 3, syncing: false, lastError: null }, false)).toBe(true);
  });

  it("disparaît quand la file est vidée, même après un ancien échec", () => {
    expect(syncFailureVisible({ pending: 0, syncing: false, lastError: "offline" })).toBe(false);
    expect(syncFailureVisible({ pending: 0, syncing: false, lastError: null }, false)).toBe(false);
  });

  it("ne s'affiche pas pendant un envoi ni sans erreur", () => {
    expect(syncFailureVisible({ pending: 3, syncing: true, lastError: "HTTP 500" })).toBe(false);
    expect(syncFailureVisible({ pending: 3, syncing: false, lastError: null })).toBe(false);
  });
});
