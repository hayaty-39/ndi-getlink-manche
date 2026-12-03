import { describe, expect, it } from "vitest";
import { hashToPath, parseRoute, routeToHash } from "./router";

describe("router", () => {
  it("reconnaît toutes les routes d'ARCHITECTURE §5", () => {
    expect(parseRoute("#/")).toEqual({ name: "home" });
    expect(parseRoute("")).toEqual({ name: "home" });
    expect(parseRoute("#/rooms")).toEqual({ name: "rooms" });
    expect(parseRoute("#/room/inventions")).toEqual({ name: "room", id: "inventions" });
    expect(parseRoute("#/room/inventions/crispr-2012")).toEqual({
      name: "room",
      id: "inventions",
      objectId: "crispr-2012",
    });
    expect(parseRoute("#/timeline")).toEqual({ name: "timeline" });
    expect(parseRoute("#/journey")).toEqual({ name: "journey" });
    expect(parseRoute("#/living")).toEqual({ name: "living" });
    expect(parseRoute("#/hunt")).toEqual({ name: "hunt" });
    expect(parseRoute("#/quiz")).toEqual({ name: "quiz" });
  });

  it("renvoie l'accueil pour une route inconnue", () => {
    expect(parseRoute("#/nope")).toEqual({ name: "home" });
    expect(parseRoute("#/room/")).toEqual({ name: "home" });
    expect(parseRoute("#/room/a/b/c")).toEqual({ name: "home" });
  });

  it("fait l'aller-retour route ↔ hash", () => {
    expect(routeToHash({ name: "room", id: "discoveries" })).toBe("#/room/discoveries");
    expect(routeToHash({ name: "room", id: "discoveries", objectId: "higgs-boson-2012" })).toBe(
      "#/room/discoveries/higgs-boson-2012",
    );
    expect(hashToPath(routeToHash({ name: "quiz" }))).toBe("/quiz");
    expect(hashToPath("#/rooms/")).toBe("/rooms");
  });
});
