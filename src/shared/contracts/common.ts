export type Lang = "fr" | "en";
export type Localized = { fr: string; en: string };
export type Unsubscribe = () => void;
export type Listener<T> = (value: T) => void;
