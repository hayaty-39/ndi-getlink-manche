// API publique du module offline (ARCHITECTURE §4).
// ME-1 : StorageService réel. ME-2 : NetworkService réel.
// createOfflineServices(language) arrive en ME-4 ; d'ici là, src/integration utilise les mocks.
export { createIdbStorage, type IdbStorageOptions } from "./storage/createIdbStorage";
export {
  createNetworkService,
  type NetworkServiceOptions,
  type RealNetworkService,
} from "./network/createNetworkService";
