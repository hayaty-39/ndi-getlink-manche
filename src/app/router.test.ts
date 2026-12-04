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
    expect(parseRoute("#/play")).toEqual({ name: "play" });
    expect(parseRoute("#/passport")).toEqual({ name: "passport" });
    expect(parseRoute("#/duel")).toEqual({ name: "duel" });
    expect(parseRoute("#/party")).toEqual({ name: "party" });
    expect(parseRoute("#/torch")).toEqual({ name: "party" });
    expect(parseRoute("#/demo")).toEqual({ name: "demo" });
  });

  it("lit l'année et le filtre de la frise, et ignore les valeurs invalides", () => {
    expect(parseRoute("#/timeline?year=2015&cat=discovery")).toEqual({
      name: "timeline",
      year: 2015,
      cat: "discovery",
    });
    expect(parseRoute("#/timeline?year=abc&cat=nope")).toEqual({ name: "timeline" });
    expect(routeToHash({ name: "timeline", year: 2042, cat: "innovation" })).toBe(
      "#/timeline?year=2042&cat=innovation",
    );
    expect(routeToHash({ name: "timeline" })).toBe("#/timeline");
    expect(parseRoute(routeToHash({ name: "timeline", year: 2007 }))).toEqual({ name: "timeline", year: 2007 });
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
    expect(hashToPath(routeToHash({ name: "play" }))).toBe("/play");
    expect(hashToPath(routeToHash({ name: "passport" }))).toBe("/passport");
    expect(hashToPath("#/rooms/")).toBe("/rooms");
  });
});
