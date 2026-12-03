/**
 * GET /api/health — sonde de connectivité (fonction Vercel, runtime Node.js).
 * Utilisée par NetworkService.probe() (src/modules/offline/network).
 *
 * Ne lit ni n'écrit aucune donnée. Jamais mise en cache : ni par le navigateur,
 * ni par le CDN Vercel, ni par le Service Worker (/api/* en NetworkOnly).
 * Le client vérifie le corps : { ok: true, service: "timeportal" }.
 */

const NO_STORE = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
} as const;

export function GET(): Response {
  return new Response(JSON.stringify({ ok: true, service: "timeportal", time: Date.now() }), {
    status: 200,
    headers: NO_STORE,
  });
}

export function HEAD(): Response {
  return new Response(null, { status: 200, headers: NO_STORE });
}
