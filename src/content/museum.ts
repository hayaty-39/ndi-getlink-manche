import type {
  Category,
  Localized,
  MuseumObject,
  TimelineEntry,
} from "../shared/contracts";

/**
 * Contenu du musée (HA-1, Hayaty).
 *
 * Règles (CLAUDE.md §8.3) :
 * - year <= 2026 : fait réel, `isProjection: false`, `source` = référence vérifiable.
 * - year  > 2026 : PROJECTION FICTIVE, `isProjection: true`, `source: null`,
 *   affichée avec l'étiquette « Projection fictive / Fictional projection ».
 *
 * Les images (`imageSrc`) sont des SVG LOCAUX à dessiner dans public/images/museum/ (HA-3).
 */

export type RoomId = MuseumObject["roomId"];

export interface MuseumRoom {
  id: RoomId;
  category: Category;
  title: Localized;
  intro: Localized;
}

export const museumRooms: MuseumRoom[] = [
  {
    id: "inventions",
    category: "invention",
    title: { fr: "Inventions", en: "Inventions" },
    intro: {
      fr: "Des outils conçus par l'Humanité qui ont changé la vie quotidienne et la médecine.",
      en: "Tools designed by humanity that changed daily life and medicine.",
    },
  },
  {
    id: "discoveries",
    category: "discovery",
    title: { fr: "Découvertes", en: "Discoveries" },
    intro: {
      fr: "Ce que la science a révélé sur l'Univers, de la particule au trou noir.",
      en: "What science revealed about the Universe, from particles to black holes.",
    },
  },
  {
    id: "innovations",
    category: "innovation",
    title: { fr: "Innovations", en: "Innovations" },
    intro: {
      fr: "Des percées techniques qui ouvrent de nouvelles façons de faire.",
      en: "Technical breakthroughs that open new ways of doing things.",
    },
  },
];

const img = (id: string) => `/images/museum/${id}.svg`;

export const museumObjects: MuseumObject[] = [
  /* ───────────── Salle Inventions ───────────── */
  {
    id: "smartphone-2007",
    roomId: "inventions",
    year: 2007,
    category: "invention",
    title: { fr: "Le smartphone tactile", en: "The touchscreen smartphone" },
    summary: {
      fr: "Un téléphone piloté au doigt sur un écran multitouch.",
      en: "A phone controlled by finger on a multi-touch screen.",
    },
    details: {
      fr: "Le 9 janvier 2007, Apple présente l'iPhone : téléphone, baladeur et navigateur Internet réunis, sans clavier physique, commandés par un écran tactile multipoint. Ce format est devenu la référence des smartphones.",
      en: "On 9 January 2007, Apple unveiled the iPhone: a phone, music player and web browser in one, with no physical keyboard, controlled by a multi-touch screen. This format became the standard for smartphones.",
    },
    imageSrc: img("smartphone-2007"),
    isProjection: false,
    source: "Apple, communiqué de presse « Apple Reinvents the Phone with iPhone », 9 janvier 2007",
  },
  {
    id: "crispr-2012",
    roomId: "inventions",
    year: 2012,
    category: "invention",
    title: { fr: "Les ciseaux génétiques CRISPR-Cas9", en: "CRISPR-Cas9 genetic scissors" },
    summary: {
      fr: "Un outil pour couper l'ADN à un endroit précis.",
      en: "A tool to cut DNA at a precise location.",
    },
    details: {
      fr: "En 2012, Emmanuelle Charpentier et Jennifer Doudna montrent que le système CRISPR-Cas9 peut être programmé pour couper l'ADN à un endroit choisi. Cet outil a reçu le prix Nobel de chimie 2020.",
      en: "In 2012, Emmanuelle Charpentier and Jennifer Doudna showed that the CRISPR-Cas9 system can be programmed to cut DNA at a chosen site. The tool was awarded the 2020 Nobel Prize in Chemistry.",
    },
    imageSrc: img("crispr-2012"),
    isProjection: false,
    source: "Jinek et al., Science 337 (2012) 816–821 ; prix Nobel de chimie 2020 (nobelprize.org)",
  },
  {
    id: "mrna-vaccine-2020",
    roomId: "inventions",
    year: 2020,
    category: "invention",
    title: { fr: "Les vaccins à ARN messager", en: "Messenger RNA vaccines" },
    summary: {
      fr: "Des vaccins qui apprennent aux cellules à se défendre.",
      en: "Vaccines that teach cells to defend themselves.",
    },
    details: {
      fr: "Fin 2020, les premiers vaccins à ARN messager contre la COVID-19 sont autorisés. Ils reposent sur les travaux de Katalin Karikó et Drew Weissman sur l'ARN modifié, récompensés par le prix Nobel de physiologie ou médecine 2023.",
      en: "In late 2020, the first messenger RNA vaccines against COVID-19 were authorised. They build on Katalin Karikó and Drew Weissman's work on modified RNA, awarded the 2023 Nobel Prize in Physiology or Medicine.",
    },
    imageSrc: img("mrna-vaccine-2020"),
    isProjection: false,
    source: "Prix Nobel de physiologie ou médecine 2023, communiqué de l'Assemblée Nobel (nobelprize.org)",
  },
  {
    id: "offline-translator-2038",
    roomId: "inventions",
    year: 2038,
    category: "invention",
    title: { fr: "Le traducteur de poche universel", en: "The universal pocket translator" },
    summary: {
      fr: "Projection : une conversation fluide dans toutes les langues, sans réseau.",
      en: "Projection: fluent conversation in any language, without a network.",
    },
    details: {
      fr: "Projection fictive imaginée pour ce musée : un petit appareil traduit la parole en temps réel, entièrement hors ligne, pour que chacun puisse se comprendre, même sous la Manche.",
      en: "Fictional projection imagined for this museum: a small device translates speech in real time, entirely offline, so everyone can understand each other, even under the Channel.",
    },
    imageSrc: img("offline-translator-2038"),
    isProjection: true,
    source: null,
  },

  /* ───────────── Salle Découvertes ───────────── */
  {
    id: "higgs-boson-2012",
    roomId: "discoveries",
    year: 2012,
    category: "discovery",
    title: { fr: "Le boson de Higgs", en: "The Higgs boson" },
    summary: {
      fr: "La particule liée à l'origine de la masse.",
      en: "The particle linked to the origin of mass.",
    },
    details: {
      fr: "Le 4 juillet 2012, les expériences ATLAS et CMS du CERN annoncent l'observation d'une nouvelle particule compatible avec le boson de Higgs, prédit dans les années 1960. François Englert et Peter Higgs reçoivent le prix Nobel de physique 2013.",
      en: "On 4 July 2012, CERN's ATLAS and CMS experiments announced the observation of a new particle consistent with the Higgs boson, predicted in the 1960s. François Englert and Peter Higgs received the 2013 Nobel Prize in Physics.",
    },
    imageSrc: img("higgs-boson-2012"),
    isProjection: false,
    source: "CERN, séminaire du 4 juillet 2012 ; ATLAS et CMS, Physics Letters B 716 (2012)",
  },
  {
    id: "gravitational-waves-2015",
    roomId: "discoveries",
    year: 2015,
    category: "discovery",
    title: { fr: "Les ondes gravitationnelles", en: "Gravitational waves" },
    summary: {
      fr: "Les vibrations de l'espace-temps enfin captées.",
      en: "Ripples in space-time, detected at last.",
    },
    details: {
      fr: "Le 14 septembre 2015, les détecteurs LIGO captent pour la première fois des ondes gravitationnelles, émises par la fusion de deux trous noirs. Annoncée en février 2016, la découverte confirme une prédiction d'Einstein ; elle est récompensée par le prix Nobel de physique 2017.",
      en: "On 14 September 2015, the LIGO detectors recorded gravitational waves for the first time, emitted by two merging black holes. Announced in February 2016, the discovery confirmed a prediction by Einstein and was awarded the 2017 Nobel Prize in Physics.",
    },
    imageSrc: img("gravitational-waves-2015"),
    isProjection: false,
    source: "LIGO Scientific Collaboration et Virgo, Physical Review Letters 116, 061102 (2016)",
  },
  {
    id: "black-hole-image-2019",
    roomId: "discoveries",
    year: 2019,
    category: "discovery",
    title: { fr: "La première image d'un trou noir", en: "The first image of a black hole" },
    summary: {
      fr: "L'ombre du trou noir de la galaxie M87.",
      en: "The shadow of the black hole in galaxy M87.",
    },
    details: {
      fr: "Le 10 avril 2019, la collaboration Event Horizon Telescope publie la première image de l'ombre d'un trou noir, au centre de la galaxie M87, obtenue en combinant des radiotélescopes du monde entier.",
      en: "On 10 April 2019, the Event Horizon Telescope collaboration published the first image of a black hole's shadow, at the centre of galaxy M87, obtained by combining radio telescopes around the world.",
    },
    imageSrc: img("black-hole-image-2019"),
    isProjection: false,
    source: "Event Horizon Telescope Collaboration, The Astrophysical Journal Letters 875, L1 (2019)",
  },
  {
    id: "exoplanet-biosignature-2046",
    roomId: "discoveries",
    year: 2046,
    category: "discovery",
    title: { fr: "Un signe de vie ailleurs ?", en: "A sign of life elsewhere?" },
    summary: {
      fr: "Projection : une trace possible de vie dans l'atmosphère d'une exoplanète.",
      en: "Projection: a possible trace of life in an exoplanet's atmosphere.",
    },
    details: {
      fr: "Projection fictive imaginée pour ce musée : des télescopes repèrent dans l'atmosphère d'une planète lointaine un mélange de gaz difficile à expliquer sans vie. Aucune découverte de ce type n'a eu lieu à ce jour.",
      en: "Fictional projection imagined for this museum: telescopes spot a mix of gases in a distant planet's atmosphere that is hard to explain without life. No such discovery has been made to date.",
    },
    imageSrc: img("exoplanet-biosignature-2046"),
    isProjection: true,
    source: null,
  },

  /* ───────────── Salle Innovations ───────────── */
  {
    id: "reusable-rocket-2015",
    roomId: "innovations",
    year: 2015,
    category: "innovation",
    title: { fr: "La fusée qui revient se poser", en: "The rocket that lands back" },
    summary: {
      fr: "Un premier étage de fusée orbitale récupéré intact.",
      en: "An orbital rocket's first stage recovered intact.",
    },
    details: {
      fr: "Le 21 décembre 2015, le premier étage d'une fusée Falcon 9 de SpaceX se pose à la verticale à Cap Canaveral après avoir lancé des satellites en orbite : une étape vers des lanceurs réutilisables.",
      en: "On 21 December 2015, the first stage of a SpaceX Falcon 9 rocket landed vertically at Cape Canaveral after launching satellites into orbit: a step towards reusable launchers.",
    },
    imageSrc: img("reusable-rocket-2015"),
    isProjection: false,
    source: "SpaceX, mission ORBCOMM-2, 21 décembre 2015",
  },
  {
    id: "alphafold-2020",
    roomId: "innovations",
    year: 2020,
    category: "innovation",
    title: { fr: "AlphaFold et le repliement des protéines", en: "AlphaFold and protein folding" },
    summary: {
      fr: "Une IA qui prédit la forme 3D des protéines.",
      en: "An AI that predicts the 3D shape of proteins.",
    },
    details: {
      fr: "En 2020, lors de la compétition CASP14, le programme AlphaFold 2 de DeepMind prédit la structure de protéines avec une précision proche de l'expérience. Demis Hassabis et John Jumper partagent le prix Nobel de chimie 2024 pour ces travaux.",
      en: "In 2020, at the CASP14 competition, DeepMind's AlphaFold 2 predicted protein structures with accuracy close to experiments. Demis Hassabis and John Jumper shared the 2024 Nobel Prize in Chemistry for this work.",
    },
    imageSrc: img("alphafold-2020"),
    isProjection: false,
    source: "Jumper et al., Nature 596 (2021) 583–589 ; prix Nobel de chimie 2024 (nobelprize.org)",
  },
  {
    id: "fusion-ignition-2022",
    roomId: "innovations",
    year: 2022,
    category: "innovation",
    title: { fr: "L'ignition de la fusion", en: "Fusion ignition" },
    summary: {
      fr: "Plus d'énergie produite par la fusion que reçue par la cible.",
      en: "More fusion energy out than laser energy delivered to the target.",
    },
    details: {
      fr: "Le 5 décembre 2022, la National Ignition Facility (Lawrence Livermore, États-Unis) obtient pour la première fois une réaction de fusion qui libère plus d'énergie que celle apportée par les lasers à la cible. Une étape scientifique, encore loin d'une centrale électrique.",
      en: "On 5 December 2022, the National Ignition Facility (Lawrence Livermore, USA) achieved for the first time a fusion reaction releasing more energy than the lasers delivered to the target. A scientific milestone, still far from a power plant.",
    },
    imageSrc: img("fusion-ignition-2022"),
    isProjection: false,
    source: "Lawrence Livermore National Laboratory, annonce du 13 décembre 2022 (tir du 5 décembre 2022)",
  },
  {
    id: "fusion-grid-2042",
    roomId: "innovations",
    year: 2042,
    category: "innovation",
    title: { fr: "La lumière de la fusion sur le réseau", en: "Fusion power on the grid" },
    summary: {
      fr: "Projection : une centrale à fusion alimente une ville.",
      en: "Projection: a fusion plant powers a city.",
    },
    details: {
      fr: "Projection fictive imaginée pour ce musée : une centrale à fusion fournit de l'électricité en continu à une ville entière. Aujourd'hui, aucune centrale à fusion ne produit d'électricité pour le réseau.",
      en: "Fictional projection imagined for this museum: a fusion plant continuously supplies electricity to a whole city. Today, no fusion plant produces electricity for the grid.",
    },
    imageSrc: img("fusion-grid-2042"),
    isProjection: true,
    source: null,
  },
];

/** Repères supplémentaires de la frise (sans fiche). */
const extraTimeline: TimelineEntry[] = [
  {
    year: 2006,
    category: "discovery",
    title: {
      fr: "Pluton devient une planète naine",
      en: "Pluto becomes a dwarf planet",
    },
    isProjection: false,
    source: "Union astronomique internationale, résolution B5, 24 août 2006",
  },
  {
    year: 2022,
    category: "discovery",
    title: {
      fr: "Premières images du télescope James Webb",
      en: "First images from the James Webb Space Telescope",
    },
    isProjection: false,
    source: "NASA, ESA, CSA, publication des premières images, 12 juillet 2022",
  },
];

/** Frise 2006–2046, triée par année. */
export const timeline: TimelineEntry[] = [
  ...museumObjects.map(
    (o): TimelineEntry => ({
      year: o.year,
      category: o.category,
      title: o.title,
      objectId: o.id,
      isProjection: o.isProjection,
      source: o.source,
    }),
  ),
  ...extraTimeline,
].sort((a, b) => a.year - b.year);

/** Années limites de la frise et de la « frontière » réel / projection. */
export const TIMELINE_START = 2006;
export const TIMELINE_END = 2046;
export const PROJECTION_AFTER = 2026;

export const objectsByRoom = (roomId: RoomId): MuseumObject[] =>
  museumObjects.filter((o) => o.roomId === roomId);

export const findObject = (id: string): MuseumObject | undefined =>
  museumObjects.find((o) => o.id === id);
