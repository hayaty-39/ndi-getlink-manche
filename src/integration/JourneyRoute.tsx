import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { JourneyExperience } from "../modules/journey";

/**
 * Route #/journey (HA-6) : branche l'écran de Khadije sur le routeur.
 * Seul src/integration/ importe les modules (CLAUDE.md §4).
 */
export function JourneyRoute({ services }: { services: AppServices }) {
  return (
    <JourneyExperience
      services={services}
      onExit={() => navigate({ name: "home" })}
      onOpenActivity={(type) => navigate({ name: type === "treasure" ? "hunt" : "quiz" })}
    />
  );
}
