import type { Lang, Listener, Unsubscribe } from "./common";

export interface LanguageService {
  getLang(): Lang;
  setLang(lang: Lang, reason?: "user" | "journey"): Promise<void>;
  t(key: string, vars?: Record<string, string | number>): string;
  registerMessages(namespace: string, messages: { fr: Record<string, string>; en: Record<string, string> }): void;
  subscribe(l: Listener<Lang>): Unsubscribe;
}
