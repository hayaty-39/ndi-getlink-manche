import { useEffect, useState } from "react";
import type { StorageService } from "../shared/contracts";

/** Routes d'ARCHITECTURE §5. `objectId` : fiche ouverte dans la salle (#/room/:id/:objectId). */
export type Route =
  | { name: "home" }
  | { name: "rooms" }
  | { name: "room"; id: string; objectId?: string }
  | { name: "timeline" }
  | { name: "journey" }
  | { name: "living" }
  | { name: "hunt" }
  | { name: "quiz" };

const STATIC: Record<string, Route> = {
  "/": { name: "home" },
  "/rooms": { name: "rooms" },
  "/timeline": { name: "timeline" },
  "/journey": { name: "journey" },
  "/living": { name: "living" },
  "/hunt": { name: "hunt" },
  "/quiz": { name: "quiz" },
};

/** "#/room/inventions" → "/room/inventions" ; vide → "/". */
export function hashToPath(hash: string): string {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "");
  return path.startsWith("/") ? path : "/" + path;
}

/** Route inconnue → accueil. */
export function parseRoute(hash: string): Route {
  const path = hashToPath(hash);
  const known = STATIC[path];
  if (known) return known;
  const room = /^\/room\/([\w-]+)(?:\/([\w-]+))?$/.exec(path);
  if (room?.[1]) return room[2] ? { name: "room", id: room[1], objectId: room[2] } : { name: "room", id: room[1] };
  return { name: "home" };
}

export function routeToHash(route: Route): string {
  if (route.name === "home") return "#/";
  if (route.name === "room") return route.objectId ? `#/room/${route.id}/${route.objectId}` : `#/room/${route.id}`;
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
