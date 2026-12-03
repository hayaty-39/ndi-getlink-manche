/**
 * Stockages de /api/sync (décision D-1, Meymate) :
 * - Upstash Redis (durable) si les variables d'environnement sont présentes sur Vercel :
 *   KV_REST_API_URL + KV_REST_API_TOKEN, ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.
 *   Appel REST via fetch (aucune dépendance npm). Idempotence : SET … NX, atomique par id.
 * - Sinon : mémoire de l'instance (éphémère, perdue au redémarrage de la fonction) ;
 *   la réponse le dit avec durable: false.
 */
import type { StoredSyncItem, SyncStore } from "./syncCore.js";

export const KEY_PREFIX = "timeportal:sync:";

export function createMemorySyncStore(): SyncStore & { size(): number } {
  const items = new Map<string, StoredSyncItem>();
  return {
    durable: false,
    async putIfAbsent(entries) {
      return entries.map((e) => {
        if (items.has(e.item.id)) return false;
        items.set(e.item.id, e);
        return true;
      });
    },
    size: () => items.size,
  };
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export function createUpstashSyncStore(url: string, token: string, fetchImpl: FetchLike = fetch): SyncStore {
  return {
    durable: true,
    async putIfAbsent(entries) {
      if (entries.length === 0) return [];
      const commands = entries.map((e) => ["SET", KEY_PREFIX + e.item.id, JSON.stringify(e), "NX"]);
      const res = await fetchImpl(`${url.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(commands),
      });
      if (!res.ok) throw new Error(`upstash ${res.status}`);
      const results: unknown = await res.json();
      if (!Array.isArray(results) || results.length !== entries.length) throw new Error("upstash: bad response");
      return results.map((r) => {
        if (typeof r !== "object" || r === null || "error" in r) throw new Error("upstash: command failed");
        return (r as { result: unknown }).result === "OK"; // null = clé déjà présente = doublon
      });
    },
  };
}

let memoryStore: SyncStore | null = null;

export function syncStoreFromEnv(env: Record<string, string | undefined>): SyncStore {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return createUpstashSyncStore(url, token);
  memoryStore ??= createMemorySyncStore();
  return memoryStore;
}
