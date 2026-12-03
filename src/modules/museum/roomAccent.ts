import type { RoomId } from "../../content/museum";

/** Accent de chaque salle (DESIGN §3), utilisé via la variable CSS --room-accent. */
export const ROOM_ACCENT: Record<RoomId, string> = {
  inventions: "var(--gold-400)",
  discoveries: "var(--cyan-300)",
  innovations: "var(--ice-200)",
};
