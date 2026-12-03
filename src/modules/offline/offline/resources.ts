/**
 * Logique pure : quelles ressources doivent être en cache pour que la page
 * se recharge hors ligne.
 */

/** Page de repli de Workbox (navigateFallback) : toujours exigée. */
export const FALLBACK_PAGE = "/index.html";

/** Fichiers volontairement hors précache (le SW lui-même) ou jamais mis en cache (/api). */
const EXCLUDED = [/^\/sw\.js$/, /^\/workbox-[\w-]+\.js$/, /^\/api\//, /^\/@/, /^\/node_modules\//];

/**
 * Chemins (sans query ni hash, dédoublonnés, triés) à vérifier :
 * index.html + ressources de même origine chargées par la page, hors exclusions.
 */
export function requiredResources(urls: string[], origin: string): string[] {
  const paths = new Set<string>([FALLBACK_PAGE]);
  for (const raw of urls) {
    let url: URL;
    try {
      url = new URL(raw, origin);
    } catch {
      continue;
    }
    if (url.origin !== origin) continue; // ressource externe : ne devrait pas exister (CLAUDE.md §6)
    if (url.pathname === "/" || url.pathname.endsWith(".html")) continue; // documents : couverts par FALLBACK_PAGE
    if (EXCLUDED.some((re) => re.test(url.pathname))) continue;
    paths.add(url.pathname);
  }
  return [...paths].sort();
}

/** Ressources absentes du cache, vérifiées en parallèle. */
export async function missingResources(
  paths: string[],
  isCached: (url: string) => Promise<boolean>,
): Promise<string[]> {
  const checks = await Promise.all(
    paths.map(async (p) => ({ p, ok: await isCached(p).catch(() => false) })),
  );
  return checks.filter((c) => !c.ok).map((c) => c.p);
}
