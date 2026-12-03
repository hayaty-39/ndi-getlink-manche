// API publique du module offline (ARCHITECTURE §4).
// Pour l'intégration (HA-5), seul createOfflineServices est nécessaire.
export { createOfflineServices } from "./createOfflineServices";
export { offlineMessages } from "./offline.messages";

// Services individuels (tests, pages dev, ME-5).
export { createIdbStorage, type IdbStorageOptions } from "./storage/createIdbStorage";
export {
  createNetworkService,
  type NetworkServiceOptions,
  type RealNetworkService,
} from "./network/createNetworkService";
export { createOfflineService, type OfflineServiceOptions } from "./offline/createOfflineService";
export { createSyncService, type RealSyncService, type SyncServiceOptions } from "./sync/createSyncService";
