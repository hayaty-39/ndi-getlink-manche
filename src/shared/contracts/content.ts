import type { Localized } from "./common";

export type Category = "invention" | "discovery" | "innovation";

export interface MuseumObject {
  id: string;
  roomId: "inventions" | "discoveries" | "innovations";
  year: number;
  category: Category;
  title: Localized;
  summary: Localized;
  details: Localized;
  imageSrc: string;          // chemin LOCAL
  isProjection: boolean;     // true obligatoire si year > 2026
  source: string | null;     // obligatoire si isProjection === false
}

export interface TimelineEntry {
  year: number;
  category: Category;
  title: Localized;
  objectId?: string;
  isProjection: boolean;
  source: string | null;
}

export interface Riddle {
  id: string;
  order: number;
  question: Localized;
  hints: [Localized, Localized, Localized];
  choices?: Localized[];
  answer: Localized;                 // réponse attendue (ou texte du bon choix)
  correctIndex?: number;
  basePoints: 100;                   // −20 par indice, minimum 20
}

export type QuizLevel = "easy" | "medium" | "hard";
export interface QuizQuestion {
  id: string;
  level: QuizLevel;
  text: Localized;
  choices: [Localized, Localized, Localized, Localized];
  correctIndex: 0 | 1 | 2 | 3;
  source: string | null;
}
