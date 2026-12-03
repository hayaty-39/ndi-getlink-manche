import type { AppServices } from "../shared/contracts";
import { appMessages, createLanguageService } from "../shared/i18n";
import { createJourneyController } from "../modules/journey";
import {
  createMockNetwork,
  createMockOffline,
  createMockStorage,
  createMockSync,
} from "../shared/mocks";

/**
 * Assemble les services de l'application.
 * Réels : LanguageService, JourneyController (Khadije, HA-6).
 * En MOCK : storage/network/sync/offline, remplacés par createOfflineServices (Meymate) en HA-5.
 */
export function createAppServices(): AppServices {
  const sync = createMockSync();
  const storage = createMockStorage(sync);
  const network = createMockNetwork();
  const offline = createMockOffline();
  const language = createLanguageService({ storage });
  language.registerMessages("app", appMessages);
  void language.restore();
  const journey = createJourneyController({ language, network });

  return { storage, network, sync, offline, language, journey };
}
