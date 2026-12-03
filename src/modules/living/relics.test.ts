import { describe, expect, it } from "vitest";
import { findObject } from "../../content/museum";
import { RELICS } from "./relics";

describe("reliques du Living Museum", () => {
  it("il y a exactement 3 reliques, sans doublon", () => {
    expect(RELICS).toHaveLength(3);
    expect(new Set(RELICS.map((r) => r.objectId)).size).toBe(3);
  });

  it.each(RELICS.map((r) => r.objectId))("%s existe dans le contenu du musée, avec une source", (id) => {
    const object = findObject(id);
    expect(object).toBeDefined();
    expect(object?.isProjection).toBe(false);
    expect(object?.source).toBeTruthy();
    expect(object?.title.fr && object.title.en).toBeTruthy();
  });

  it("une relique par salle", () => {
    const rooms = RELICS.map((r) => findObject(r.objectId)?.roomId).sort();
    expect(rooms).toEqual(["discoveries", "innovations", "inventions"]);
  });
});
