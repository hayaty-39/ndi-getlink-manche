import type { Listener, Unsubscribe } from "./common";

export type ConnectionState = "online" | "offline" | "degraded";

export interface NetworkService {
  getState(): ConnectionState;
  probe(): Promise<ConnectionState>;   // vérifie réellement (voir §6)
  subscribe(l: Listener<ConnectionState>): Unsubscribe;
}
