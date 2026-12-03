import type { StorageService } from "./storage";
import type { NetworkService, NetworkSimulation } from "./network";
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
  /** Le réseau de l'application sait aussi être simulé pour la démo (v2, HA-11). */
  network: NetworkService & NetworkSimulation;
  journey: JourneyController;
}
