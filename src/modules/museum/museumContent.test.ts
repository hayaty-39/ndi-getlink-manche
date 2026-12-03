import { describe, expect, it } from "vitest";
import {
  findObject,
  museumObjects,
  museumRooms,
  objectsByRoom,
  PROJECTION_AFTER,
  timeline,
  TIMELINE_END,
  TIMELINE_START,
} from "../../content/museum";

const filled = (s: { fr: string; en: string }) => s.fr.trim() !== "" && s.en.trim() !== "";

describe("contenu du musée (HA-1)", () => {
  it("contient 3 salles × 4 objets", () => {
    expect(museumRooms).toHaveLength(3);
    museumRooms.forEach((room) => expect(objectsByRoom(room.id)).toHaveLength(4));
    expect(museumObjects).toHaveLength(12);
  });

  it("a des identifiants uniques", () => {
    const ids = museumObjects.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("range chaque objet dans la salle de sa catégorie", () => {
    museumObjects.forEach((o) => {
      const room = museumRooms.find((r) => r.id === o.roomId);
      expect(room?.category, o.id).toBe(o.category);
    });
  });

  it("étiquette tout ce qui est après 2026 comme projection, sans source", () => {
    museumObjects.forEach((o) => {
      expect(o.isProjection, o.id).toBe(o.year > PROJECTION_AFTER);
      if (o.isProjection) expect(o.source, o.id).toBeNull();
    });
  });

  it("donne une source à chaque fait réel", () => {
    museumObjects
      .filter((o) => !o.isProjection)
      .forEach((o) => expect(o.source?.trim(), o.id).toBeTruthy());
  });

  it("a des textes FR et EN complets et une image locale", () => {
    museumObjects.forEach((o) => {
      expect(filled(o.title) && filled(o.summary) && filled(o.details), o.id).toBe(true);
      expect(o.imageSrc, o.id).toMatch(/^\/images\/museum\/[\w-]+\.svg$/);
    });
    museumRooms.forEach((r) => expect(filled(r.title) && filled(r.intro)).toBe(true));
  });

  it("annonce chaque projection comme fictive dans ses détails", () => {
    museumObjects
      .filter((o) => o.isProjection)
      .forEach((o) => {
        expect(o.details.fr, o.id).toMatch(/Projection fictive/);
        expect(o.details.en, o.id).toMatch(/Fictional projection/);
      });
  });

  it("a une frise triée, dans 2006–2046, cohérente avec les fiches", () => {
    const years = timeline.map((e) => e.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years[0]).toBe(TIMELINE_START);
    expect(years[years.length - 1]).toBe(TIMELINE_END);
    timeline.forEach((e) => {
      expect(e.isProjection).toBe(e.year > PROJECTION_AFTER);
      if (!e.isProjection) expect(e.source?.trim()).toBeTruthy();
      if (e.objectId) expect(findObject(e.objectId)?.year).toBe(e.year);
      expect(filled(e.title)).toBe(true);
    });
    museumObjects.forEach((o) =>
      expect(timeline.some((e) => e.objectId === o.id), o.id).toBe(true),
    );
  });

  it("a une image locale pour chaque objet (public/images/museum)", () => {
    const files = Object.keys(import.meta.glob("/public/images/museum/*.svg"));
    museumObjects.forEach((o) => {
      expect(o.imageSrc.startsWith("/images/museum/"), o.id).toBe(true);
      expect(files, o.imageSrc).toContain(`/public${o.imageSrc}`);
    });
  });
});
