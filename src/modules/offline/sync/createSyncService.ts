/**
 * SyncService réel (ME-5), ARCHITECTURE §6.4. Jamais de faux succès :
 * - La file vit dans IndexedDB (`syncQueue`) et survit au rechargement.
 * - flush() envoie la file par lots : POST /api/sync { clientId, items }.
 * - Un élément quitte la file UNIQUEMENT si son id est dans `acknowledged` ou `duplicates`
 *   d'une réponse 200 valide. Toute autre issue (réseau coupé, timeout, 4xx, 5xx, réponse
 *   invalide) : la file est gardée, lastError est renseigné, nouvel essai plus tard (backoff).
 * - Déclenchement automatique : au démarrage, au retour du réseau, après chaque ajout.
 * - Le réseau vu est celui de NetworkService, simulation de démo comprise (ME-9) : hors ligne simulé,
 *   la file attend comme en vrai ; dégradé (réel ou simulé), l'envoi automatique est reporté
 *   d'au moins DEGRADED_FLUSH_DELAY_MS (un envoi demandé par flush() part tout de suite).
 * - Progression : seul le DERNIER instantané compte ; un nouvel instantané remplace les
 *   précédents encore en attente (pas ceux en cours d'envoi). Les scores ne sont jamais fusionnés.
 */
import type {
  ConnectionState,
  NetworkService,
  SyncItem,
  SyncResult,
  SyncService,
  SyncStatus,
} from "../../../shared/contracts";
import { createEmitter } from "../../../shared/utils/emitter";
import type { SyncQueueBackend } from "./queueBackend";

export const SYNC_ENDPOINT = "/api/sync";
export const OFFLINE_ERROR = "offline: queue kept on device";
/** Réseau dégradé : délai minimal avant un envoi automatique. */
export const DEGRADED_FLUSH_DELAY_MS = 15_000;

export interface SyncServiceOptions {
  backend: SyncQueueBackend;
  /** Pour savoir quand envoyer et pour re-sonder après un échec. */
  network?: Pick<NetworkService, "getState" | "probe" | "subscribe">;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  endpoint?: string;
  /** Identifiant de l'appareil pour cette session (informatif : l'idempotence repose sur les ids). */
  clientId?: string;
  batchSize?: number;
  timeoutMs?: number;
  backoffBaseMs?: number;
  backoffMaxMs?: number;
  /** Délai entre un ajout et l'envoi automatique (regroupe les écritures rapprochées). */
  debounceMs?: number;
  /** Délai minimal d'un envoi automatique quand le réseau est dégradé. */
  degradedDelayMs?: number;
  /** false : aucun envoi automatique (tests, pages dev). */
  autoFlush?: boolean;
  newId?: () => string;
  now?: () => number;
}

export interface RealSyncService extends SyncService {
  /** Résout quand la file existante a été relue depuis IndexedDB. */
  ready: Promise<void>;
  getQueue(): Promise<SyncItem[]>;
  /** Le serveur stocke-t-il durablement (D-1) ? null tant qu'aucun envoi n'a réussi. */
  isServerDurable(): boolean | null;
  dispose(): void;
}

interface AckBody {
  acknowledged: string[];
  duplicates: string[];
  durable?: boolean;
}

function isAckBody(v: unknown): v is AckBody {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  const strings = (x: unknown) => Array.isArray(x) && x.every((s) => typeof s === "string");
  return strings(r.acknowledged) && strings(r.duplicates);
}

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function createSyncService(options: SyncServiceOptions): RealSyncService {
  const { backend, network } = options;
  const doFetch = options.fetch ?? ((url: string, init: RequestInit) => fetch(url, init));
  const endpoint = options.endpoint ?? SYNC_ENDPOINT;
  const newId = options.newId ?? (() => crypto.randomUUID());
  const now = options.now ?? (() => Date.now());
  const clientId = options.clientId ?? newId();
  const batchSize = options.batchSize ?? 50;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const backoffBaseMs = options.backoffBaseMs ?? 2_000;
  const backoffMaxMs = options.backoffMaxMs ?? 60_000;
  const debounceMs = options.debounceMs ?? 1_000;
  const degradedDelayMs = options.degradedDelayMs ?? DEGRADED_FLUSH_DELAY_MS;
  const autoFlush = options.autoFlush ?? true;

  const emitter = createEmitter<SyncStatus>();
  let status: SyncStatus = { pending: 0, syncing: false, lastSyncAt: null, lastError: null };
  let running: Promise<SyncResult> | null = null;
  let inFlight = new Set<string>();
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let durable: boolean | null = null;
  let disposed = false;

  const update = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch };
    emitter.emit(status);
  };
  const refreshPending = async () => update({ pending: await backend.count() });
  const isOffline = () => network?.getState() === "offline";
  const isDegraded = () => network?.getState() === "degraded";

  const clearTimer = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  /** Programme un envoi automatique (remplace celui déjà prévu) ; reporté si le réseau est dégradé. */
  const schedule = (delayMs: number) => {
    if (!autoFlush || disposed) return;
    clearTimer();
    const delay = isDegraded() ? Math.max(delayMs, degradedDelayMs) : delayMs;
    timer = setTimeout(() => {
      timer = null;
      if (!isOffline()) void flush();
    }, delay);
  };
  const backoffDelay = () => Math.min(backoffMaxMs, backoffBaseMs * 2 ** Math.max(0, failures - 1));

  async function getQueue(): Promise<SyncItem[]> {
    return (await backend.getAll()).sort((a, b) => a.createdAt - b.createdAt);
  }

  async function postBatch(items: SyncItem[]): Promise<AckBody> {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await doFetch(endpoint, {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ clientId, items }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`server responded ${res.status}`);
      const body: unknown = await res.json().catch(() => null);
      if (!isAckBody(body)) throw new Error("invalid server response");
      return body;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw new Error("sync timeout");
      throw err;
    } finally {
      clearTimeout(t);
    }
  }

  async function run(): Promise<SyncResult> {
    clearTimer();
    await refreshPending();
    if (isOffline()) {
      update({ lastError: OFFLINE_ERROR });
      return { ok: false, sent: 0, acknowledged: [], error: OFFLINE_ERROR };
    }

    update({ syncing: true });
    const acknowledged: string[] = [];
    let sent = 0;
    try {
      // Les lots se suivent tant que le serveur confirme tout ; la limite évite toute boucle sans fin.
      for (let round = 0; round < 50; round++) {
        const batch = (await getQueue()).slice(0, batchSize);
        if (batch.length === 0) break;
        const ids = new Set(batch.map((i) => i.id));
        inFlight = ids;
        sent += batch.length;
        const body = await postBatch(batch);
        if (typeof body.durable === "boolean") durable = body.durable;
        const confirmed = [...body.acknowledged, ...body.duplicates].filter((id) => ids.has(id));
        await backend.remove(confirmed);
        acknowledged.push(...confirmed);
        await refreshPending();
        if (confirmed.length < batch.length) {
          throw new Error(`server confirmed ${confirmed.length}/${batch.length} items`);
        }
      }
      failures = 0;
      update({ syncing: false, lastSyncAt: now(), lastError: null });
      return { ok: true, sent, acknowledged };
    } catch (err) {
      failures += 1;
      const error = message(err);
      update({ syncing: false, lastError: error });
      void network?.probe(); // un échec d'envoi peut signaler une coupure (ARCHITECTURE §6.3)
      schedule(backoffDelay());
      return { ok: false, sent, acknowledged, error };
    } finally {
      inFlight = new Set();
      await refreshPending().catch(() => undefined);
    }
  }

  function flush(): Promise<SyncResult> {
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  async function enqueue(item: Omit<SyncItem, "id" | "createdAt">): Promise<void> {
    const full: SyncItem = {
      id: newId(),
      kind: item.kind,
      payload: structuredClone(item.payload),
      createdAt: now(),
    };
    if (full.kind === "progress") {
      const stale = (await backend.getAll())
        .filter((i) => i.kind === "progress" && !inFlight.has(i.id))
        .map((i) => i.id);
      await backend.remove(stale);
    }
    await backend.add(full);
    await refreshPending();
    if (failures === 0) schedule(debounceMs); // en échec : on laisse le backoff décider
  }

  const onNetwork = (state: ConnectionState) => {
    if (state === "offline") {
      clearTimer();
      return;
    }
    failures = 0; // retour du réseau : on réessaie tout de suite
    if (status.pending > 0) schedule(0);
  };
  const unsubscribe = network?.subscribe(onNetwork);

  const ready = refreshPending()
    .then(() => {
      if (status.pending > 0) schedule(debounceMs);
    })
    .catch((err: unknown) => update({ lastError: `sync queue unreadable: ${message(err)}` }));

  return {
    ready,
    enqueue,
    flush,
    getStatus: () => status,
    subscribe: emitter.subscribe,
    getQueue,
    isServerDurable: () => durable,
    dispose() {
      disposed = true;
      clearTimer();
      unsubscribe?.();
    },
  };
}
