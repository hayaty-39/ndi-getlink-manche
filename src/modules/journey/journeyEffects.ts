import type { JourneyEvent, LanguageService } from "../../shared/contracts";

/** Ce dont les effets ont besoin du document (injectable pour les tests). */
export interface EffectsDocument {
  documentElement: { dataset: Record<string, string | undefined> };
}

/** Durée du tremblement ROUGH_SEA (la classe CSS est retirée ensuite). */
export const ROUGH_SEA_MS = 1_200;

export interface JourneyEffects {
  apply(event: JourneyEvent): void;
  /** Revient à l'état normal (thème clair, pas de tremblement). La langue n'est pas modifiée. */
  clear(): void;
}

/**
 * Effets GLOBAUX des événements (ARCHITECTURE §3.2), appliqués même si l'écran de traversée n'est pas affiché :
 * - ROUGH_SEA     : <html data-journey-fx="rough-sea"> pendant ROUGH_SEA_MS (CSS : tremblement, coupé si mouvement réduit)
 * - TUNNEL_ENTRY  : <html data-theme="dark">
 * - UK_CONTROL    : language.setLang("en", "journey")
 * - FRANCE_RETURN : language.setLang("fr", "journey") et retour au thème clair (« la lumière revient », DESIGN §5.5)
 * - FAMILY_BREAK  : rien de global (la proposition d'activité est affichée par JourneyExperience)
 */
export function createJourneyEffects(
  language: Pick<LanguageService, "setLang">,
  doc: EffectsDocument | null,
): JourneyEffects {
  let roughSeaTimer: ReturnType<typeof setTimeout> | null = null;

  const data = () => doc?.documentElement.dataset;

  const stopRoughSea = () => {
    if (roughSeaTimer !== null) clearTimeout(roughSeaTimer);
    roughSeaTimer = null;
    const d = data();
    if (d) delete d.journeyFx;
  };

  return {
    apply(event) {
      const d = data();
      switch (event.type) {
        case "ROUGH_SEA":
          stopRoughSea();
          if (d) d.journeyFx = "rough-sea";
          roughSeaTimer = setTimeout(stopRoughSea, ROUGH_SEA_MS);
          break;
        case "TUNNEL_ENTRY":
          if (d) d.theme = "dark";
          break;
        case "UK_CONTROL":
          void language.setLang("en", "journey");
          break;
        case "FRANCE_RETURN":
          void language.setLang("fr", "journey");
          if (d) delete d.theme;
          break;
        case "FAMILY_BREAK":
          break;
      }
    },

    clear() {
      stopRoughSea();
      const d = data();
      if (d) delete d.theme;
    },
  };
}
