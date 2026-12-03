import type { Localized, QuizLevel, QuizQuestion, Riddle } from "../shared/contracts";

/**
 * Contenu des jeux (OU-1, Oumar) : chasse au trésor (5 énigmes) et quiz famille (18 questions).
 *
 * Règles (CLAUDE.md §8.3) :
 * - Uniquement des faits réels, datés et figés, jusqu'en 2026 inclus. Aucun fait douteux.
 * - Chaque énigme et chaque question a une `source` vérifiable (format de museum.ts).
 * - Cohérent avec src/content/museum.ts (mêmes dates, mêmes chiffres).
 *
 * Trou de contrat : `Riddle` (shared/contracts/content.ts) n'a pas de champ `source`.
 * En attendant que Hayaty l'ajoute, la source vit dans le type local `SourcedRiddle`,
 * qui reste assignable à `Riddle`.
 *
 * Pas de projection : `Riddle` et `QuizQuestion` n'ont pas de champ `isProjection`,
 * donc aucun contenu des jeux ne porte sur un fait postérieur à 2026.
 */

/** `year` : année de la découverte (celle citée dans la question), affichée en filigrane. */
export type SourcedRiddle = Riddle & { source: string; year: number };

export const RIDDLE_COUNT = 5;
export const QUIZ_PER_LEVEL = 6;
export const QUIZ_TIME_LIMIT_MS = 20_000;
export const RIDDLE_BASE_POINTS = 100;
export const HINT_PENALTY = 20;
export const RIDDLE_MIN_POINTS = 20;

/** Chasse au trésor : une remontée du temps, de 2006 à 2022. */
export const treasureRiddles: SourcedRiddle[] = [
  {
    id: "riddle-01",
    order: 1,
    year: 2006,
    question: {
      fr: "En 2006, les astronomes m'ont retiré mon titre de planète : je suis devenue une « planète naine ». Qui suis-je ?",
      en: "In 2006, astronomers took away my planet title: I became a \"dwarf planet\". Who am I?",
    },
    hints: [
      {
        fr: "Je tourne autour du Soleil, très loin, au-delà de Neptune.",
        en: "I orbit the Sun, very far away, beyond Neptune.",
      },
      {
        fr: "La décision a été votée à Prague par l'Union astronomique internationale.",
        en: "The decision was voted in Prague by the International Astronomical Union.",
      },
      {
        fr: "Mon nom est celui du dieu romain des Enfers.",
        en: "My name is that of the Roman god of the underworld.",
      },
    ],
    choices: [
      { fr: "Mercure", en: "Mercury" },
      { fr: "Neptune", en: "Neptune" },
      { fr: "Pluton", en: "Pluto" },
      { fr: "Uranus", en: "Uranus" },
    ],
    answer: { fr: "Pluton", en: "Pluto" },
    correctIndex: 2,
    basePoints: 100,
    source: "Union astronomique internationale, résolutions B5 et B6, 24 août 2006 (iau.org)",
  },
  {
    id: "riddle-02",
    order: 2,
    year: 2012,
    question: {
      fr: "Prédite dans les années 1960, je n'ai été observée qu'en 2012. Je suis liée à l'origine de la masse. Qui suis-je ?",
      en: "Predicted in the 1960s, I was only observed in 2012. I am linked to the origin of mass. What am I?",
    },
    hints: [
      {
        fr: "Je suis une particule élémentaire, bien plus petite qu'un atome.",
        en: "I am an elementary particle, far smaller than an atom.",
      },
      {
        fr: "On m'a repérée dans le plus grand accélérateur du monde, au CERN, près de Genève.",
        en: "I was spotted in the world's largest particle accelerator, at CERN near Geneva.",
      },
      {
        fr: "Mon nom honore un physicien britannique, prix Nobel 2013.",
        en: "My name honours a British physicist, Nobel laureate in 2013.",
      },
    ],
    choices: [
      { fr: "Le boson de Higgs", en: "The Higgs boson" },
      { fr: "L'électron", en: "The electron" },
      { fr: "Le neutrino", en: "The neutrino" },
      { fr: "Le photon", en: "The photon" },
    ],
    answer: { fr: "Le boson de Higgs", en: "The Higgs boson" },
    correctIndex: 0,
    basePoints: 100,
    source: "CERN, séminaire du 4 juillet 2012 ; ATLAS et CMS, Physics Letters B 716 (2012)",
  },
  {
    id: "riddle-03",
    order: 3,
    year: 2015,
    question: {
      fr: "Einstein nous avait prédites en 1916. En 2015, deux détecteurs géants nous ont enfin captées. Que sommes-nous ?",
      en: "Einstein predicted us in 1916. In 2015, two giant detectors finally caught us. What are we?",
    },
    hints: [
      {
        fr: "Nous sommes des vibrations de l'espace-temps lui-même.",
        en: "We are ripples in space-time itself.",
      },
      {
        fr: "Les deux détecteurs LIGO, aux États-Unis, nous ont repérées.",
        en: "The two LIGO detectors, in the United States, picked us up.",
      },
      {
        fr: "Nous sommes nées de la fusion de deux trous noirs.",
        en: "We were born from the merger of two black holes.",
      },
    ],
    choices: [
      { fr: "Les ondes radio", en: "Radio waves" },
      { fr: "Les rayons X", en: "X-rays" },
      { fr: "Les ondes sismiques", en: "Seismic waves" },
      { fr: "Les ondes gravitationnelles", en: "Gravitational waves" },
    ],
    answer: { fr: "Les ondes gravitationnelles", en: "Gravitational waves" },
    correctIndex: 3,
    basePoints: 100,
    source: "LIGO Scientific Collaboration et Virgo, Physical Review Letters 116, 061102 (2016)",
  },
  {
    id: "riddle-04",
    order: 4,
    year: 2019,
    question: {
      fr: "En 2019, on a publié la toute première image de mon ombre. Même la lumière ne peut pas m'échapper. Qui suis-je ?",
      en: "In 2019, the very first image of my shadow was published. Not even light can escape me. What am I?",
    },
    hints: [
      {
        fr: "Je me cache au cœur d'une galaxie lointaine.",
        en: "I hide at the heart of a distant galaxy.",
      },
      {
        fr: "Des radiotélescopes du monde entier ont été combinés pour me photographier.",
        en: "Radio telescopes all over the world were combined to photograph me.",
      },
      {
        fr: "Sur l'image, je ressemble à un anneau orangé autour d'un disque sombre.",
        en: "In the picture, I look like an orange ring around a dark disc.",
      },
    ],
    choices: [
      { fr: "Une étoile à neutrons", en: "A neutron star" },
      { fr: "Un trou noir", en: "A black hole" },
      { fr: "Une supernova", en: "A supernova" },
      { fr: "Une naine blanche", en: "A white dwarf" },
    ],
    answer: { fr: "Un trou noir", en: "A black hole" },
    correctIndex: 1,
    basePoints: 100,
    source: "Event Horizon Telescope Collaboration, The Astrophysical Journal Letters 875, L1 (2019)",
  },
  {
    id: "riddle-05",
    order: 5,
    year: 2022,
    question: {
      fr: "Lancé le 25 décembre 2021, j'ai dévoilé mes premières images en juillet 2022. Je vois l'Univers en infrarouge. Qui suis-je ?",
      en: "Launched on 25 December 2021, I revealed my first images in July 2022. I see the Universe in infrared. What am I?",
    },
    hints: [
      {
        fr: "Je suis un télescope spatial, successeur d'un célèbre télescope lancé en 1990.",
        en: "I am a space telescope, successor to a famous telescope launched in 1990.",
      },
      {
        fr: "Je suis né d'une collaboration entre la NASA, l'ESA et l'Agence spatiale canadienne.",
        en: "I was built by NASA, ESA and the Canadian Space Agency together.",
      },
      {
        fr: "Je porte le nom d'un ancien administrateur de la NASA.",
        en: "I am named after a former NASA administrator.",
      },
    ],
    choices: [
      { fr: "Le télescope James Webb", en: "The James Webb telescope" },
      { fr: "Le télescope Hubble", en: "The Hubble telescope" },
      { fr: "Le satellite Gaia", en: "The Gaia satellite" },
      { fr: "Le télescope Kepler", en: "The Kepler telescope" },
    ],
    answer: { fr: "Le télescope James Webb", en: "The James Webb telescope" },
    correctIndex: 0,
    basePoints: 100,
    source: "NASA, ESA, CSA, lancement du 25 décembre 2021 et publication des premières images, 12 juillet 2022 (nasa.gov)",
  },
];

/**
 * Badges de la chasse au trésor (OU-3, Meymate) : un par énigme résolue.
 * Ce sont des noms de jeu (récompenses), pas des faits : aucune source nécessaire.
 * Noms épicènes pour que chaque joueur s'y reconnaisse.
 */
export const treasureBadges: Record<string, Localized> = {
  "riddle-01": { fr: "Sentinelle de Pluton", en: "Pluto Sentinel" },
  "riddle-02": { fr: "Éclat de Higgs", en: "Higgs Spark" },
  "riddle-03": { fr: "Écho de l'espace-temps", en: "Space-time Echo" },
  "riddle-04": { fr: "Ombre du trou noir", en: "Black Hole Shadow" },
  "riddle-05": { fr: "Œil infrarouge", en: "Infrared Eye" },
};

/**
 * Objet secret final (OU-3) : récompense FICTIVE du jeu, venue du futur du musée.
 * Ce n'est pas un objet historique : il s'affiche toujours avec l'étiquette
 * « Projection fictive / Fictional projection » (CLAUDE.md §8.3).
 */
export const treasureSecret = {
  id: "secret-portal-key",
  badge: { fr: "Clé du Portail", en: "Portal Key" } satisfies Localized,
  title: { fr: "La Clé du Portail", en: "The Portal Key" } satisfies Localized,
  description: {
    fr: "Une clé imaginaire, forgée à partir des cinq découvertes que tu viens de retrouver. Elle n'existe pas : c'est la récompense de ta chasse, gardée par le musée de 2046.",
    en: "An imaginary key, forged from the five discoveries you just found. It does not exist: it is the reward for your hunt, kept by the museum of 2046.",
  } satisfies Localized,
  isProjection: true,
} as const;

/** Quiz famille : 6 faciles, 6 moyennes, 6 difficiles. */
export const quizQuestions: QuizQuestion[] = [
  /* ───────────── Facile ───────────── */
  {
    id: "quiz-easy-01",
    level: "easy",
    text: {
      fr: "Quel appareil Apple a-t-elle présenté le 9 janvier 2007 ?",
      en: "Which device did Apple unveil on 9 January 2007?",
    },
    choices: [
      { fr: "L'iPod", en: "The iPod" },
      { fr: "L'iPhone", en: "The iPhone" },
      { fr: "L'iMac", en: "The iMac" },
      { fr: "L'iPad", en: "The iPad" },
    ],
    correctIndex: 1,
    source: "Apple, communiqué de presse « Apple Reinvents the Phone with iPhone », 9 janvier 2007",
  },
  {
    id: "quiz-easy-02",
    level: "easy",
    text: {
      fr: "Combien de planètes compte le Système solaire depuis 2006 ?",
      en: "How many planets has the Solar System had since 2006?",
    },
    choices: [
      { fr: "7", en: "7" },
      { fr: "9", en: "9" },
      { fr: "10", en: "10" },
      { fr: "8", en: "8" },
    ],
    correctIndex: 3,
    source: "Union astronomique internationale, résolution B5, 24 août 2006 (iau.org)",
  },
  {
    id: "quiz-easy-03",
    level: "easy",
    text: {
      fr: "Sur quoi le petit robot Philae s'est-il posé en 2014 ?",
      en: "What did the little Philae lander touch down on in 2014?",
    },
    choices: [
      { fr: "Une comète", en: "A comet" },
      { fr: "Mars", en: "Mars" },
      { fr: "Un astéroïde", en: "An asteroid" },
      { fr: "La Lune", en: "The Moon" },
    ],
    correctIndex: 0,
    source: "ESA, atterrissage de Philae sur la comète 67P/Tchourioumov-Guérassimenko, 12 novembre 2014 (esa.int)",
  },
  {
    id: "quiz-easy-04",
    level: "easy",
    text: {
      fr: "Sur quelle planète le rover Perseverance s'est-il posé en 2021 ?",
      en: "On which planet did the Perseverance rover land in 2021?",
    },
    choices: [
      { fr: "Vénus", en: "Venus" },
      { fr: "Jupiter", en: "Jupiter" },
      { fr: "Mars", en: "Mars" },
      { fr: "Mercure", en: "Mercury" },
    ],
    correctIndex: 2,
    source: "NASA, atterrissage du rover Perseverance, 18 février 2021 (nasa.gov)",
  },
  {
    id: "quiz-easy-05",
    level: "easy",
    text: {
      fr: "Où l'astronaute Thomas Pesquet a-t-il vécu en 2016-2017 ?",
      en: "Where did astronaut Thomas Pesquet live in 2016–2017?",
    },
    choices: [
      { fr: "La station Mir", en: "The Mir station" },
      { fr: "La Station spatiale internationale", en: "The International Space Station" },
      { fr: "La station Tiangong", en: "The Tiangong station" },
      { fr: "Sur la Lune", en: "On the Moon" },
    ],
    correctIndex: 1,
    source: "ESA, mission Proxima de Thomas Pesquet, 2016-2017 (esa.int)",
  },
  {
    id: "quiz-easy-06",
    level: "easy",
    text: {
      fr: "Contre quelle maladie les premiers vaccins à ARN messager ont-ils été autorisés fin 2020 ?",
      en: "Against which disease were the first messenger RNA vaccines authorised in late 2020?",
    },
    choices: [
      { fr: "La COVID-19", en: "COVID-19" },
      { fr: "La rougeole", en: "Measles" },
      { fr: "Le paludisme", en: "Malaria" },
      { fr: "La varicelle", en: "Chickenpox" },
    ],
    correctIndex: 0,
    source: "Prix Nobel de physiologie ou médecine 2023, communiqué de l'Assemblée Nobel (nobelprize.org)",
  },

  /* ───────────── Moyen ───────────── */
  {
    id: "quiz-medium-01",
    level: "medium",
    text: {
      fr: "Quel outil Emmanuelle Charpentier et Jennifer Doudna ont-elles mis au point en 2012 ?",
      en: "Which tool did Emmanuelle Charpentier and Jennifer Doudna develop in 2012?",
    },
    choices: [
      { fr: "La PCR", en: "PCR" },
      { fr: "Le séquençage de l'ADN", en: "DNA sequencing" },
      { fr: "Le microscope électronique", en: "The electron microscope" },
      { fr: "CRISPR-Cas9", en: "CRISPR-Cas9" },
    ],
    correctIndex: 3,
    source: "Jinek et al., Science 337 (2012) 816–821 ; prix Nobel de chimie 2020 (nobelprize.org)",
  },
  {
    id: "quiz-medium-02",
    level: "medium",
    text: {
      fr: "Que prédit le programme d'intelligence artificielle AlphaFold ?",
      en: "What does the artificial intelligence program AlphaFold predict?",
    },
    choices: [
      { fr: "La météo", en: "The weather" },
      { fr: "Le cours de la Bourse", en: "Stock prices" },
      { fr: "La forme 3D des protéines", en: "The 3D shape of proteins" },
      { fr: "L'orbite des comètes", en: "Comet orbits" },
    ],
    correctIndex: 2,
    source: "Jumper et al., Nature 596 (2021) 583–589 ; prix Nobel de chimie 2024 (nobelprize.org)",
  },
  {
    id: "quiz-medium-03",
    level: "medium",
    text: {
      fr: "Quelle entreprise a fait atterrir pour la première fois l'étage d'une fusée orbitale, en 2015 ?",
      en: "Which company first landed the stage of an orbital rocket, in 2015?",
    },
    choices: [
      { fr: "Blue Origin", en: "Blue Origin" },
      { fr: "SpaceX", en: "SpaceX" },
      { fr: "Arianespace", en: "Arianespace" },
      { fr: "Boeing", en: "Boeing" },
    ],
    correctIndex: 1,
    source: "SpaceX, mission ORBCOMM-2, 21 décembre 2015",
  },
  {
    id: "quiz-medium-04",
    level: "medium",
    text: {
      fr: "Dans quel pays la fusion a-t-elle libéré plus d'énergie que reçue par la cible, en 2022 ?",
      en: "In which country did fusion release more energy than the target received, in 2022?",
    },
    choices: [
      { fr: "Les États-Unis", en: "The United States" },
      { fr: "La France", en: "France" },
      { fr: "Le Japon", en: "Japan" },
      { fr: "La Chine", en: "China" },
    ],
    correctIndex: 0,
    source: "Lawrence Livermore National Laboratory, annonce du 13 décembre 2022 (tir du 5 décembre 2022) (llnl.gov)",
  },
  {
    id: "quiz-medium-05",
    level: "medium",
    text: {
      fr: "Dans quelle galaxie se trouve le trou noir photographié en 2019 ?",
      en: "In which galaxy is the black hole photographed in 2019?",
    },
    choices: [
      { fr: "La Voie lactée", en: "The Milky Way" },
      { fr: "Andromède", en: "Andromeda" },
      { fr: "Le Grand Nuage de Magellan", en: "The Large Magellanic Cloud" },
      { fr: "M87", en: "M87" },
    ],
    correctIndex: 3,
    source: "Event Horizon Telescope Collaboration, The Astrophysical Journal Letters 875, L1 (2019)",
  },
  {
    id: "quiz-medium-06",
    level: "medium",
    text: {
      fr: "Quel pays a posé une sonde près du pôle Sud de la Lune en août 2023 ?",
      en: "Which country landed a probe near the Moon's south pole in August 2023?",
    },
    choices: [
      { fr: "La Chine", en: "China" },
      { fr: "Le Japon", en: "Japan" },
      { fr: "L'Inde", en: "India" },
      { fr: "Israël", en: "Israel" },
    ],
    correctIndex: 2,
    source: "ISRO, atterrissage de Chandrayaan-3, 23 août 2023 (isro.gov.in)",
  },

  /* ───────────── Difficile ───────────── */
  {
    id: "quiz-hard-01",
    level: "hard",
    text: {
      fr: "Quel jour les détecteurs LIGO ont-ils capté la première onde gravitationnelle ?",
      en: "On what day did the LIGO detectors catch the first gravitational wave?",
    },
    choices: [
      { fr: "14 septembre 2015", en: "14 September 2015" },
      { fr: "11 février 2016", en: "11 February 2016" },
      { fr: "4 juillet 2012", en: "4 July 2012" },
      { fr: "10 avril 2019", en: "10 April 2019" },
    ],
    correctIndex: 0,
    source: "LIGO Scientific Collaboration et Virgo, Physical Review Letters 116, 061102 (2016)",
  },
  {
    id: "quiz-hard-02",
    level: "hard",
    text: {
      fr: "Combien de segments hexagonaux forment le miroir principal du télescope James Webb ?",
      en: "How many hexagonal segments make up the James Webb telescope's primary mirror?",
    },
    choices: [
      { fr: "6", en: "6" },
      { fr: "12", en: "12" },
      { fr: "18", en: "18" },
      { fr: "36", en: "36" },
    ],
    correctIndex: 2,
    source: "NASA, « Webb's Mirrors », page officielle de la mission (webb.nasa.gov)",
  },
  {
    id: "quiz-hard-03",
    level: "hard",
    text: {
      fr: "En quelle année François Englert et Peter Higgs ont-ils reçu le prix Nobel de physique ?",
      en: "In which year did François Englert and Peter Higgs receive the Nobel Prize in Physics?",
    },
    choices: [
      { fr: "2012", en: "2012" },
      { fr: "2013", en: "2013" },
      { fr: "2015", en: "2015" },
      { fr: "2017", en: "2017" },
    ],
    correctIndex: 1,
    source: "Prix Nobel de physique 2013, communiqué de l'Académie royale des sciences de Suède (nobelprize.org)",
  },
  {
    id: "quiz-hard-04",
    level: "hard",
    text: {
      fr: "En quelle année la sonde Voyager 1 a-t-elle atteint l'espace interstellaire ?",
      en: "In which year did the Voyager 1 probe reach interstellar space?",
    },
    choices: [
      { fr: "2004", en: "2004" },
      { fr: "2018", en: "2018" },
      { fr: "2021", en: "2021" },
      { fr: "2012", en: "2012" },
    ],
    correctIndex: 3,
    source: "NASA/JPL, annonce du 12 septembre 2013 (passage le 25 août 2012) (nasa.gov)",
  },
  {
    id: "quiz-hard-05",
    level: "hard",
    text: {
      fr: "Quelle entreprise a créé le programme AlphaFold ?",
      en: "Which company created the AlphaFold program?",
    },
    choices: [
      { fr: "DeepMind", en: "DeepMind" },
      { fr: "OpenAI", en: "OpenAI" },
      { fr: "IBM", en: "IBM" },
      { fr: "Nvidia", en: "Nvidia" },
    ],
    correctIndex: 0,
    source: "Jumper et al. (DeepMind), Nature 596 (2021) 583–589",
  },
  {
    id: "quiz-hard-06",
    level: "hard",
    text: {
      fr: "Combien de faisceaux laser la National Ignition Facility concentre-t-elle sur sa cible ?",
      en: "How many laser beams does the National Ignition Facility focus on its target?",
    },
    choices: [
      { fr: "48", en: "48" },
      { fr: "192", en: "192" },
      { fr: "512", en: "512" },
      { fr: "1 024", en: "1,024" },
    ],
    correctIndex: 1,
    source: "Lawrence Livermore National Laboratory, page de la National Ignition Facility (lasers.llnl.gov)",
  },
];

export const quizByLevel = (level: QuizLevel): QuizQuestion[] =>
  quizQuestions.filter((q) => q.level === level);

export const findRiddle = (id: string): SourcedRiddle | undefined =>
  treasureRiddles.find((r) => r.id === id);
