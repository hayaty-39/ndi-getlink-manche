/**
 * Cœur de POST /api/sync (ARCHITECTURE §6.4), indépendant de Vercel pour être testé.
 * Fichier préfixé par "_" : Vercel ne l'expose pas comme route.
 *
 * Requête : { clientId: string, items: SyncItem[] }
 * Réponse 200 : { acknowledged: string[], duplicates: string[], durable: boolean }
 *   - acknowledged : ids enregistrés par CET appel
 *   - duplicates   : ids déjà reçus avant (rejouer la file ne crée aucun doublon)
 *   - durable      : false si le stockage est éphémère (D-1) : l'interface dit alors
 *                    « reçu par le serveur », jamais « enregistré définitivement ».
 * Toute autre issue (4xx, 5xx) : le client garde sa file.
 */

export interface StoredSyncItem {
  clientId: string;
  item: { id: string; kind: "progress" | "score"; payload: unknown; createdAt: number };
  receivedAt: number;
}

export interface SyncStore {
  readonly durable: boolean;
  /** Enregistre chaque élément SEULEMENT s'il est absent (atomique par id). Renvoie true si ajouté. */
  putIfAbsent(entries: StoredSyncItem[]): Promise<boolean[]>;
}

export const MAX_ITEMS = 100;
export const MAX_BODY_BYTES = 512 * 1024;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

type Validated = { clientId: string; items: StoredSyncItem["item"][] };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "CDN-Cache-Control": "no-store",
    },
  });
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function validateSyncBody(body: unknown): Validated | string {
  if (!isRecord(body)) return "body must be an object";
  const { clientId, items } = body;
  if (typeof clientId !== "string" || !ID_PATTERN.test(clientId)) return "invalid clientId";
  if (!Array.isArray(items)) return "items must be an array";
  if (items.length > MAX_ITEMS) return `too many items (max ${MAX_ITEMS})`;
  const out: Validated["items"] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    if (!isRecord(raw)) return "invalid item";
    const { id, kind, payload, createdAt } = raw;
    if (typeof id !== "string" || !ID_PATTERN.test(id)) return "invalid item id";
    if (kind !== "progress" && kind !== "score") return `invalid kind for ${id}`;
    if (typeof createdAt !== "number" || !Number.isFinite(createdAt)) return `invalid createdAt for ${id}`;
    if (payload === undefined) return `missing payload for ${id}`;
    if (seen.has(id)) continue; // même id deux fois dans le lot : traité une fois
    seen.add(id);
    out.push({ id, kind, payload, createdAt });
  }
  return { clientId, items: out };
}

export async function handleSync(request: Request, store: SyncStore, now: () => number = Date.now): Promise<Response> {
  if (request.method !== "POST") return json(405, { error: "method not allowed" });

  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return json(413, { error: "payload too large" });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "invalid JSON" });
  }
  const valid = validateSyncBody(body);
  if (typeof valid === "string") return json(400, { error: valid });

  const receivedAt = now();
  let added: boolean[];
  try {
    added = await store.putIfAbsent(
      valid.items.map((item) => ({ clientId: valid.clientId, item, receivedAt })),
    );
  } catch {
    // Stockage indisponible : on ne confirme RIEN, le client garde sa file.
    return json(503, { error: "storage unavailable" });
  }

  const acknowledged: string[] = [];
  const duplicates: string[] = [];
  valid.items.forEach((item, i) => (added[i] ? acknowledged : duplicates).push(item.id));
  return json(200, { acknowledged, duplicates, durable: store.durable });
}
