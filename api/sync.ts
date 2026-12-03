/**
 * POST /api/sync — reçoit la file de synchronisation (fonction Vercel, runtime Node.js).
 * Logique et contrat : api/_lib/syncCore.ts. Stockage (D-1) : api/_lib/syncStores.ts.
 * Jamais mis en cache (no-store ; /api/* en NetworkOnly côté Service Worker).
 */
import { handleSync } from "./_lib/syncCore";
import { syncStoreFromEnv } from "./_lib/syncStores";

// Sans dépendre de @types/node : process.env du runtime Node de Vercel.
const env = (): Record<string, string | undefined> =>
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

export function POST(request: Request): Promise<Response> {
  return handleSync(request, syncStoreFromEnv(env()));
}

export function GET(request: Request): Promise<Response> {
  return handleSync(request, syncStoreFromEnv(env())); // -> 405
}
