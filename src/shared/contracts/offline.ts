import type { Listener, Unsubscribe } from "./common";

export interface OfflineStatus {
  state: "idle" | "preparing" | "ready" | "error";
  cachedAt: number | null;
  error?: string;
}

export interface OfflineService {
  getStatus(): OfflineStatus;
  prepare(): Promise<OfflineStatus>;   // vérifie/précharge ; "ready" seulement si réellement vérifié
  subscribe(l: Listener<OfflineStatus>): Unsubscribe;
}
