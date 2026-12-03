/**
 * Accès au store `syncQueue` (ARCHITECTURE §6.2). IndexedDB en vrai, mémoire pour les tests.
 */
import type { SyncItem } from "../../../shared/contracts";
import { openTimePortalDB, type TimePortalDatabase } from "../db";

export interface SyncQueueBackend {
  add(item: SyncItem): Promise<void>;
  getAll(): Promise<SyncItem[]>;
  /** Retire ces ids (ids absents ignorés). */
  remove(ids: string[]): Promise<void>;
  count(): Promise<number>;
}

export function createIdbQueueBackend(
  open: () => Promise<TimePortalDatabase> = () => openTimePortalDB(),
): SyncQueueBackend {
  return {
    async add(item) {
      await (await open()).put("syncQueue", item);
    },
    async getAll() {
      return (await open()).getAll("syncQueue");
    },
    async remove(ids) {
      if (ids.length === 0) return;
      const tx = (await open()).transaction("syncQueue", "readwrite");
      await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
    },
    async count() {
      return (await open()).count("syncQueue");
    },
  };
}

export function createMemoryQueueBackend(initial: SyncItem[] = []): SyncQueueBackend {
  const items = new Map(initial.map((i) => [i.id, structuredClone(i)]));
  return {
    async add(item) {
      items.set(item.id, structuredClone(item));
    },
    async getAll() {
      return [...items.values()].map((i) => structuredClone(i));
    },
    async remove(ids) {
      ids.forEach((id) => items.delete(id));
    },
    async count() {
      return items.size;
    },
  };
}
