import type { ReactElement } from "react";

/**
 * Les 3 reliques du Living Museum : une par salle, toutes des faits réels déjà sourcés
 * dans src/content/museum.ts (Hayaty). Ici, seulement le dessin SVG et son animation (CSS).
 * Dessins au trait génériques : aucun logo ni marque.
 */
export interface Relic {
  /** id de l'objet dans museumObjects (src/content/museum.ts). */
  objectId: string;
  Art: () => ReactElement;
}

function PhoneArt() {
  return (
    <g transform="translate(0 24)">
      <rect x="80" y="30" width="80" height="152" rx="14" />
      <rect className="lv-phone__screen" x="88" y="46" width="64" height="118" rx="4" />
      <circle cx="120" cy="173" r="4" />
      {/* Deux doigts en même temps : le multipoint. */}
      <circle className="lv-phone__touch lv-phone__touch--1" cx="108" cy="92" r="7" />
      <circle className="lv-phone__touch lv-phone__touch--2" cx="134" cy="122" r="7" />
      <path className="lv-phone__glyph" d="M100 70h40M100 140h22" />
    </g>
  );
}

function BlackHoleArt() {
  return (
    <>
      <circle className="lv-hole__halo" cx="120" cy="110" r="82" />
      <g className="lv-hole__ring">
        <circle cx="120" cy="110" r="66" strokeDasharray="150 18 60 22 40 26" />
        <circle cx="120" cy="110" r="58" strokeDasharray="4 9" />
      </g>
      <circle className="lv-hole__shadow" cx="120" cy="110" r="42" />
      <path d="M40 206h160" />
    </>
  );
}

function RocketArt() {
  return (
    <>
      <g className="lv-rocket__stage">
        <rect x="108" y="40" width="24" height="112" rx="3" />
        <path d="M108 60h24M108 70h24" />
        <path d="M104 52l4 4M136 52l-4 4" />
        <path className="lv-rocket__legs" d="M110 150l-18 38M130 150l18 38" />
        <path className="lv-rocket__flame" d="M113 154q7 34 14 0" />
      </g>
      <path d="M48 196h144" />
      <path className="lv-rocket__pad" d="M96 196l8-8h32l8 8" />
    </>
  );
}

export const RELICS: readonly Relic[] = [
  { objectId: "smartphone-2007", Art: PhoneArt },
  { objectId: "black-hole-image-2019", Art: BlackHoleArt },
  { objectId: "reusable-rocket-2015", Art: RocketArt },
];
