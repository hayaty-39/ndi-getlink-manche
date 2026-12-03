import { describe, expect, it, vi } from "vitest";
import { createLanguageService, type DocumentLike } from "./createLanguageService";
import { createMockStorage } from "../mocks";

const fakeDoc = (): DocumentLike => ({ documentElement: { lang: "" } });

const messages = {
  fr: { hello: "Bonjour {name}", onlyFr: "Seulement en français", count: "{n} points" },
  en: { hello: "Hello {name}", count: "{n} points" },
};

describe("LanguageService", () => {
  it("démarre en français par défaut et écrit <html lang>", () => {
    const doc = fakeDoc();
    const lang = createLanguageService({ doc });
    expect(lang.getLang()).toBe("fr");
    expect(doc.documentElement.lang).toBe("fr");
  });

  it("traduit une clé enregistrée avec son namespace", () => {
    const lang = createLanguageService({ doc: null });
    lang.registerMessages("demo", messages);
    expect(lang.t("demo.hello", { name: "Ada" })).toBe("Bonjour Ada");
  });

  it("change de langue, met à jour <html lang> et retraduit", async () => {
    const doc = fakeDoc();
    const lang = createLanguageService({ doc });
    lang.registerMessages("demo", messages);
    await lang.setLang("en", "journey");
    expect(lang.getLang()).toBe("en");
    expect(doc.documentElement.lang).toBe("en");
    expect(lang.t("demo.hello", { name: "Ada" })).toBe("Hello Ada");
  });

  it("interpole les nombres et laisse intactes les variables absentes", () => {
    const lang = createLanguageService({ doc: null });
    lang.registerMessages("demo", messages);
    expect(lang.t("demo.count", { n: 80 })).toBe("80 points");
    expect(lang.t("demo.hello")).toBe("Bonjour {name}");
    expect(lang.t("demo.hello", { other: 1 })).toBe("Bonjour {name}");
  });

  it("se replie sur l'autre langue puis sur la clé", async () => {
    const lang = createLanguageService({ doc: null, initialLang: "en" });
    lang.registerMessages("demo", messages);
    expect(lang.t("demo.onlyFr")).toBe("Seulement en français");
    expect(lang.t("demo.unknown")).toBe("demo.unknown");
  });

  it("isole les namespaces", () => {
    const lang = createLanguageService({ doc: null });
    lang.registerMessages("games", { fr: { title: "Jeux" }, en: { title: "Games" } });
    lang.registerMessages("museum", { fr: { title: "Musée" }, en: { title: "Museum" } });
    expect(lang.t("games.title")).toBe("Jeux");
    expect(lang.t("museum.title")).toBe("Musée");
  });

  it("notifie les abonnés seulement si la langue change, et permet de se désabonner", async () => {
    const lang = createLanguageService({ doc: null });
    const listener = vi.fn();
    const unsubscribe = lang.subscribe(listener);
    await lang.setLang("fr");
    expect(listener).not.toHaveBeenCalled();
    await lang.setLang("en");
    expect(listener).toHaveBeenCalledWith("en");
    unsubscribe();
    await lang.setLang("fr");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("persiste la langue via StorageService et la restaure", async () => {
    const storage = createMockStorage();
    const first = createLanguageService({ doc: null, storage });
    await first.setLang("en", "user");
    expect(await storage.getPreferences()).toEqual({ lang: "en" });

    const doc = fakeDoc();
    const second = createLanguageService({ doc, storage });
    expect(second.getLang()).toBe("fr");
    await second.restore();
    expect(second.getLang()).toBe("en");
    expect(doc.documentElement.lang).toBe("en");
  });
});
