import type { StorageService } from "./storage";
import type { NetworkService } from "./network";
import type { SyncService } from "./sync";
import type { OfflineService } from "./offline";
import type { LanguageService } from "./language";
import type { JourneyController } from "./journey";

export interface Services {
  storage: StorageService;
  network: NetworkService;
  sync: SyncService;
  offline: OfflineService;
  language: LanguageService;
}
export interface AppServices extends Services {
  journey: JourneyController;
}
