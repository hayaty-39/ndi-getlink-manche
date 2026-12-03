/**
 * ME-4 : assemble les vrais services du module offline (ARCHITECTURE §4).
 * Remplace les mocks sans changer les contrats :
 *   storage  -> IndexedDB "timeportal" (ME-1), met en file chaque progression/score
 *   network  -> sonde réelle /api/health (ME-2)
 *   sync     -> file réelle et persistante ; ENVOI pas encore disponible (ME-5) : flush() échoue honnêtement
 *   offline  -> vérification réelle SW + Cache Storage (ME-3)
 * `language` sert à enregistrer les textes du module (namespace "offline").
 */
import type { LanguageService, Services } from "../../shared/contracts";
import { createDbOpener } from "./db";
import { createNetworkService } from "./network/createNetworkService";
import { offlineMessages } from "./offline.messages";
import { createOfflineService } from "./offline/createOfflineService";
import { createIdbBackend } from "./storage/backend";
import { createIdbStorage } from "./storage/createIdbStorage";
import { createLocalSyncService } from "./sync/createLocalSyncService";
import { createIdbQueueBackend } from "./sync/queueBackend";

export function createOfflineServices(
  language: LanguageService,
): Pick<Services, "storage" | "network" | "sync" | "offline"> {
  language.registerMessages("offline", offlineMessages);

  const open = createDbOpener();
  const sync = createLocalSyncService({ backend: createIdbQueueBackend(open) });
  const storage = createIdbStorage({ sync, backend: createIdbBackend(open) });
  const network = createNetworkService();
  const offline = createOfflineService();

  return { storage, network, sync, offline };
}
