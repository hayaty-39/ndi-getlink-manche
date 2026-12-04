import { useEffect, useState } from "react";
import type { Category, StorageService } from "../shared/contracts";

/**
 * Routes d'ARCHITECTURE §5.
 * `objectId` : fiche ouverte dans la salle (#/room/:id/:objectId).
 * `year` / `cat` : année et filtre de la frise (#/timeline?year=2015&cat=discovery).
 */
export type Route =
  | { name: "home" }
  | { name: "rooms" }
  | { name: "room"; id: string; objectId?: string }
  | { name: "timeline"; year?: number; cat?: Category }
  | { name: "journey" }
  | { name: "living" }
  | { name: "hunt" }
  | { name: "quiz" }
  | { name: "play" }
  | { name: "passport" }
  | { name: "duel" }
  | { name: "party" }
  | { name: "demo" };

const STATIC: Record<string, Route> = {
  "/": { name: "home" },
  "/rooms": { name: "rooms" },
  "/timeline": { name: "timeline" },
  "/journey": { name: "journey" },
  "/living": { name: "living" },
  "/hunt": { name: "hunt" },
  "/quiz": { name: "quiz" },
  "/play": { name: "play" },
  "/passport": { name: "passport" },
  "/duel": { name: "duel" },
  "/party": { name: "party" },
  // Ancien lien de la Lampe torche (remplacée par la Fête dans le tunnel, HA-17).
  "/torch": { name: "party" },
  "/demo": { name: "demo" },
};

/** "#/room/inventions" → "/room/inventions" ; vide → "/". */
export function hashToPath(hash: string): string {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "");
  return path.startsWith("/") ? path : "/" + path;
}

const CATEGORIES: readonly Category[] = ["invention", "discovery", "innovation"];
const isCategory = (value: string | null): value is Category =>
  value !== null && (CATEGORIES as readonly string[]).includes(value);

/** Paramètres de la frise ; valeurs invalides ignorées. */
function parseTimeline(query: string): Route {
  const params = new URLSearchParams(query);
  const route: { name: "timeline"; year?: number; cat?: Category } = { name: "timeline" };
  const year = Number(params.get("year"));
  if (params.has("year") && Number.isInteger(year)) route.year = year;
  const cat = params.get("cat");
  if (isCategory(cat)) route.cat = cat;
  return route;
}

/** Route inconnue → accueil. */
export function parseRoute(hash: string): Route {
  const [rawPath = "", query = ""] = hash.replace(/^#/, "").split("?");
  const path = hashToPath(rawPath);
  if (path === "/timeline") return parseTimeline(query);
  const known = STATIC[path];
  if (known) return known;
  const room = /^\/room\/([\w-]+)(?:\/([\w-]+))?$/.exec(path);
  if (room?.[1]) return room[2] ? { name: "room", id: room[1], objectId: room[2] } : { name: "room", id: room[1] };
  return { name: "home" };
}

export function routeToHash(route: Route): string {
  if (route.name === "home") return "#/";
  if (route.name === "room") return route.objectId ? `#/room/${route.id}/${route.objectId}` : `#/room/${route.id}`;
  if (route.name === "timeline") {
    const params = new URLSearchParams();
    if (route.year !== undefined) params.set("year", String(route.year));
    if (route.cat) params.set("cat", route.cat);
    const query = params.toString();
    return query ? `#/timeline?${query}` : "#/timeline";
  }
  return `#/${route.name}`;
}

export function navigate(route: Route): void {
  window.location.hash = routeToHash(route);
}

/**
 * Suit le hash courant et enregistre lastVisitedPage (ARCHITECTURE §5).
 * Au premier rendu sans hash, rouvre la dernière page visitée.
 */
export function useHashRoute(storage: StorageService): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    let cancelled = false;
    if (!window.location.hash) {
      void storage.getProgress().then((p) => {
        if (!cancelled && !window.location.hash && p.lastVisitedPage !== "/") {
          window.location.hash = "#" + p.lastVisitedPage;
        }
      });
    }
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onChange);
    };
  }, [storage]);

  useEffect(() => {
    void storage.updateProgress({ lastVisitedPage: hashToPath(routeToHash(route)) });
  }, [route, storage]);

  return route;
}
