import type { Listener, Unsubscribe } from "./common";

export type SyncKind = "progress" | "score";

export interface SyncItem {
  id: string;            // uuid = clé d'idempotence
  kind: SyncKind;
  payload: unknown;
  createdAt: number;
}

export interface SyncStatus {
  pending: number;
  syncing: boolean;
  lastSyncAt: number | null;
  lastError: string | null;
}

export interface SyncResult {
  ok: boolean;
  sent: number;
  acknowledged: string[]; // ids confirmés par le serveur
  error?: string;
}

export interface SyncService {
  enqueue(item: Omit<SyncItem, "id" | "createdAt">): Promise<void>;
  flush(): Promise<SyncResult>;
  getStatus(): SyncStatus;
  subscribe(l: Listener<SyncStatus>): Unsubscribe;
}
