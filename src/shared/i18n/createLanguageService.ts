import type { Lang, LanguageService, StorageService } from "../contracts";
import { createEmitter } from "../utils/emitter";

type Messages = { fr: Record<string, string>; en: Record<string, string> };

/** Ce dont LanguageService a besoin du document (injectable pour les tests). */
export interface DocumentLike {
  documentElement: { lang: string };
}

export interface LanguageServiceOptions {
  initialLang?: Lang;
  /** Persistance de la langue (StorageService.setPreferences). */
  storage?: Pick<StorageService, "getPreferences" | "setPreferences">;
  /** Par défaut : `document` du navigateur s'il existe. */
  doc?: DocumentLike | null;
}

export interface RealLanguageService extends LanguageService {
  /** Relit la langue sauvegardée (à appeler une fois au démarrage). */
  restore(): Promise<void>;
}

const VAR_PATTERN = /\{(\w+)\}/g;

export function createLanguageService(options: LanguageServiceOptions = {}): RealLanguageService {
  const { storage } = options;
  const doc: DocumentLike | null =
    options.doc !== undefined ? options.doc : typeof document !== "undefined" ? document : null;
  const dictionaries: Record<Lang, Record<string, string>> = { fr: {}, en: {} };
  const emitter = createEmitter<Lang>();
  let lang: Lang = options.initialLang ?? "fr";

  const applyToDocument = () => {
    if (doc) doc.documentElement.lang = lang;
  };
  applyToDocument();

  const change = (next: Lang) => {
    if (next === lang) return false;
    lang = next;
    applyToDocument();
    emitter.emit(lang);
    return true;
  };

  return {
    getLang: () => lang,

    async setLang(next, _reason = "user") {
      if (change(next)) await storage?.setPreferences({ lang: next });
    },

    t(key, vars) {
      const other: Lang = lang === "fr" ? "en" : "fr";
      const template = dictionaries[lang][key] ?? dictionaries[other][key];
      if (template === undefined) {
        if (import.meta.env?.DEV) console.warn(`[i18n] missing key: ${key}`);
        return key;
      }
      if (!vars) return template;
      return template.replace(VAR_PATTERN, (match, name: string) =>
        name in vars ? String(vars[name]) : match,
      );
    },

    registerMessages(namespace, messages: Messages) {
      (["fr", "en"] as const).forEach((l) => {
        Object.entries(messages[l]).forEach(([k, v]) => {
          dictionaries[l][`${namespace}.${k}`] = v;
        });
      });
    },

    subscribe: emitter.subscribe,

    async restore() {
      if (!storage) return;
      const prefs = await storage.getPreferences();
      change(prefs.lang);
    },
  };
}
