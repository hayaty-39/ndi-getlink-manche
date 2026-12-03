import { describe, expect, it } from "vitest";
import { hashToPath, parseRoute, routeToHash } from "./router";

describe("router", () => {
  it("reconnaît toutes les routes d'ARCHITECTURE §5", () => {
    expect(parseRoute("#/")).toEqual({ name: "home" });
    expect(parseRoute("")).toEqual({ name: "home" });
    expect(parseRoute("#/rooms")).toEqual({ name: "rooms" });
    expect(parseRoute("#/room/inventions")).toEqual({ name: "room", id: "inventions" });
    expect(parseRoute("#/timeline")).toEqual({ name: "timeline" });
    expect(parseRoute("#/journey")).toEqual({ name: "journey" });
    expect(parseRoute("#/living")).toEqual({ name: "living" });
    expect(parseRoute("#/hunt")).toEqual({ name: "hunt" });
    expect(parseRoute("#/quiz")).toEqual({ name: "quiz" });
  });

  it("renvoie l'accueil pour une route inconnue", () => {
    expect(parseRoute("#/nope")).toEqual({ name: "home" });
    expect(parseRoute("#/room/")).toEqual({ name: "home" });
  });

  it("fait l'aller-retour route ↔ hash", () => {
    expect(routeToHash({ name: "room", id: "discoveries" })).toBe("#/room/discoveries");
    expect(hashToPath(routeToHash({ name: "quiz" }))).toBe("/quiz");
    expect(hashToPath("#/rooms/")).toBe("/rooms");
  });
});
