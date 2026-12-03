import type { AppServices, StorageService } from "../shared/contracts";
import { appMessages, createLanguageService } from "../shared/i18n";
import { createJourneyController } from "../modules/journey";
import { createOfflineServices } from "../modules/offline";
import { withNetworkSimulation } from "./withNetworkSimulation";

/**
 * Assemble les services de l'application (HA-5) — tous réels :
 * - storage / network / sync / offline : module offline de Meymate (IndexedDB, sonde /api/health,
 *   file de sync vers /api/sync, vérification SW + Cache Storage) ;
 * - language : LanguageService (src/shared/i18n), langue sauvegardée via StorageService ;
 * - journey : contrôleur de traversée de Khadije (HA-6) ;
 * - network reçoit en plus la simulation de démo (withNetworkSimulation, v2 HA-11).
 * Les mocks de src/shared/mocks restent pour les tests et les pages dev des modules.
 */
export function createAppServices(): AppServices {
  // createOfflineServices a besoin de `language`, et `language` a besoin de `storage` pour
  // sauvegarder la langue : on lui donne un relais vers le vrai storage, créé juste après.
  let storageRef: StorageService | null = null;
  const requireStorage = (): StorageService => {
    if (!storageRef) throw new Error("StorageService pas encore créé");
    return storageRef;
  };
  const language = createLanguageService({
    storage: {
      getPreferences: () => requireStorage().getPreferences(),
      setPreferences: (patch) => requireStorage().setPreferences(patch),
    },
  });
  language.registerMessages("app", appMessages);

  const offlineServices = createOfflineServices(language);
  const { storage, sync, offline } = offlineServices;
  // Simulation de démo (v2, HA-11) : toujours affichée « Simulation » à l'écran.
  const network = withNetworkSimulation(offlineServices.network);
  storageRef = storage;
  void language.restore(); // relit la langue sauvegardée dans IndexedDB

  const journey = createJourneyController({ language, network });

  return { storage, network, sync, offline, language, journey };
}
