// API publique du module offline (ARCHITECTURE §4).
// ME-1 : StorageService réel. createOfflineServices(language) arrive en ME-4 ;
// d'ici là, src/integration continue d'utiliser les mocks.
export { createIdbStorage, type IdbStorageOptions } from "./storage/createIdbStorage";
