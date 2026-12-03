/**
 * POST /api/sync — reçoit la file de synchronisation (fonction Vercel, runtime Node.js).
 * Logique et contrat : api/_lib/syncCore.ts. Stockage (D-1) : api/_lib/syncStores.ts.
 * Jamais mis en cache (no-store ; /api/* en NetworkOnly côté Service Worker).
 */
// Extensions .js obligatoires : Vercel exécute ces fichiers en ESM Node ("type": "module"),
// qui ne devine pas l'extension (sinon ERR_MODULE_NOT_FOUND → 500 sur toute requête).
import { handleSync } from "./_lib/syncCore.js";
import { syncStoreFromEnv } from "./_lib/syncStores.js";

// Sans dépendre de @types/node : process.env du runtime Node de Vercel.
const env = (): Record<string, string | undefined> =>
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

export function POST(request: Request): Promise<Response> {
  return handleSync(request, syncStoreFromEnv(env()));
}

export function GET(request: Request): Promise<Response> {
  return handleSync(request, syncStoreFromEnv(env())); // -> 405
}
