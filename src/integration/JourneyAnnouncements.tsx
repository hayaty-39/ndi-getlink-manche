import type { AppServices } from "../shared/contracts";
import { JourneyAnnouncer } from "../modules/journey";

/**
 * Annonces des événements de la traversée, sur toutes les pages (design Khadije).
 * Seul src/integration/ importe les modules (CLAUDE.md §4).
 */
export function JourneyAnnouncements({ services }: { services: AppServices }) {
  return <JourneyAnnouncer services={services} />;
}
