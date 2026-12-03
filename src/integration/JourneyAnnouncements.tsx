import type { AppServices } from "../shared/contracts";
import { navigate } from "../app/router";
import { JourneyAnnouncer } from "../modules/journey";

/**
 * Scènes et annonces des événements de la traversée, sur toutes les pages (design Khadije, KH-7).
 * FAMILY_BREAK propose d'ouvrir la page des jeux (#/play).
 * Seul src/integration/ importe les modules (CLAUDE.md §4).
 */
export function JourneyAnnouncements({ services }: { services: AppServices }) {
  return <JourneyAnnouncer services={services} onOpenPlay={() => navigate({ name: "play" })} />;
}
