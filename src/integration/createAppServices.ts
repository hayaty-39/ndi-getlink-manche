import type { AppServices } from "../shared/contracts";
import { appMessages, createLanguageService } from "../shared/i18n";
import {
  createMockJourney,
  createMockNetwork,
  createMockOffline,
  createMockStorage,
  createMockSync,
} from "../shared/mocks";

/**
 * Assemble les services de l'application.
 * M-0 : tout est en MOCK sauf LanguageService (réel).
 * HA-5 remplacera storage/network/sync/offline par createOfflineServices (Meymate),
 * HA-6 remplacera journey par createJourneyController (Khadije).
 */
export function createAppServices(): AppServices {
  const sync = createMockSync();
  const storage = createMockStorage(sync);
  const network = createMockNetwork();
  const offline = createMockOffline();
  const language = createLanguageService({ storage });
  language.registerMessages("app", appMessages);
  void language.restore();
  const journey = createMockJourney();

  return { storage, network, sync, offline, language, journey };
}
