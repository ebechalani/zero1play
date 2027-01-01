import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { planFlight } from './plan.ts';

/** By how much a row can grow or shrink. */
export const STEPS = [1, 2, 3, 4, 5, 10, 25, 100, -1, -2, -5, -10] as const;
const zStep = z.union(STEPS.map((step) => z.literal(step)));

const zFlightConfig = z.object({
  mode: z.enum(['letters', 'numbers', 'steps']).default('letters'),
  /** Only for alphabets that have both. */
  letters: z.enum(['capital', 'small']).default('capital'),
  /** The times table of this number instead of the steps of the level. 0 is none. */
  table: z.number().int().min(0).max(12).default(0),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      /** Signs to collect in a round. */
      flags: z.number().int().min(3).max(10),
      clouds: z.number().int().min(2).max(5),
      speed: z.enum(['slow', 'medium', 'fast']),
      /** The right cloud glows, and its sign can be seen on the string. */
      guide: z.boolean(),
      bobs: z.boolean(),
      craft: z.enum(['balloon', 'plane']),
      /** The last number of "one after the other". */
      highest: z.number().int().min(10).max(100),
      backwards: z.boolean(),
      steps: z.array(zStep).min(1).max(STEPS.length),
      /** Rows need not start with the step itself: 4, 7, 10. */
      anywhere: z.boolean(),
    },
    {
      1: { rounds: 4, flags: 5, clouds: 2, speed: 'slow', guide: true, bobs: false, craft: 'balloon', highest: 10, backwards: false, steps: [2, 10, 5], anywhere: false },
      2: { rounds: 4, flags: 7, clouds: 3, speed: 'medium', guide: false, bobs: false, craft: 'plane', highest: 20, backwards: false, steps: [2, 5, 10, -1], anywhere: false },
      3: { rounds: 4, flags: 8, clouds: 5, speed: 'fast', guide: false, bobs: true, craft: 'plane', highest: 100, backwards: true, steps: [3, -2, 4, 25, -5, -10], anywhere: true },
    },
  ),
});
export type FlightConfig = z.output<typeof zFlightConfig>;
export type FlightLevel = FlightConfig['levels'][1];
export type Craft = FlightLevel['craft'];

/** A letter, or a number that is written in the digits the reader uses. */
export type Sign = string | number;

export interface FlightRound {
  /** The whole string. The first ones hang there from the beginning. */
  signs: Sign[];
  given: number;
  /** For every sign to collect, what is written on the other clouds. The most tempting come first. */
  decoys: Sign[][];
  /** What is added from flag to flag, when that is what the round is about. */
  rule: number | null;
  clouds: number;
  guide: boolean;
  /** Seconds from the right edge of the sky to the left one. */
  crossing: number;
  bobs: boolean;
  craft: Craft;
  seed: number;
}

const number = (value: number) => text(String(value), String(value), String(value));
const signed = (step: number) => {
  const name = step < 0 ? `−${-step}` : `+${step}`;
  return text(name, name, name);
};

export const flight: EngineLogic<FlightConfig, FlightRound> = {
  id: 'flight',
  version: '1.0.0',
  name: text('Up in the sky', 'Dans le ciel', 'رِحْلَةٌ فِي السَّمَاء'),
  description: text(
    'Children steer a small plane and collect letters or numbers in their order.',
    'Les enfants pilotent un petit avion et attrapent les lettres ou les nombres dans l’ordre.',
    'يقود الأطفال طائرة صغيرة ويجمعون الحروف أو الأعداد بترتيبها.',
  ),
  schema: zFlightConfig,

  createConfig: ({ catalog, preset }) => zFlightConfig.parse(startingConfig('flight', catalog, preset)),
  instructions: ({ mode, levels }, difficulty, round) => {
    // Every alphabet here stands in the order of its signs, so this also tells for letters.
    if (round && round.signs[0] > round.signs[1]) {
      return mode === 'letters'
        ? text('Now backwards! Which letter comes next?', 'Maintenant à l’envers ! Quelle lettre vient après ?', 'الْآنَ بِالْعَكْس! أَيُّ حَرْفٍ يَأْتِي بَعْدَ ذٰلِك؟')
        : text('Now backwards! Which number comes next?', 'Maintenant à rebours ! Quel nombre vient après ?', 'الْآنَ بِالْعَكْس! أَيُّ عَدَدٍ يَأْتِي بَعْدَ ذٰلِك؟');
    }
    // Some rounds go backwards there, so nobody speaks of the usual order.
    const isRiddle = mode === 'steps' || forLevel(levels, difficulty).backwards;
    if (mode === 'letters') {
      return isRiddle
        ? text('Which letter comes next? Let’s fly there!', 'Quelle lettre vient après ? Vole jusqu’à elle !', 'أَيُّ حَرْفٍ يَأْتِي بَعْدَ ذٰلِك؟ لِنَطِرْ إِلَيْه!')
        : text('Let’s fly to the letters in their order!', 'Vole vers les lettres, dans l’ordre de l’alphabet !', 'لِنَطِرْ إِلَى الْحُرُوفِ بِتَرْتِيبِهَا!');
    }
    return isRiddle
      ? text('Which number comes next? Let’s fly there!', 'Quel nombre vient après ? Vole jusqu’à lui !', 'أَيُّ عَدَدٍ يَأْتِي بَعْدَ ذٰلِك؟ لِنَطِرْ إِلَيْه!')
      : text('Let’s fly to the numbers in their order!', 'Vole vers les nombres, l’un après l’autre !', 'لِنَطِرْ إِلَى الْأَعْدَادِ بِتَرْتِيبِهَا!');
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What to collect', 'À attraper', 'ما نجمعه'),
      options: [
        { value: 'letters', label: text('The alphabet', 'L’alphabet', 'حروف الهجاء') },
        { value: 'numbers', label: text('Numbers one after the other', 'Les nombres un par un', 'الأعداد واحدًا بعد الآخر') },
        { value: 'steps', label: text('Numbers in steps', 'Les nombres par bonds', 'الأعداد بقفزات') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as FlightConfig['mode'] }),
    },
    {
      id: 'letters', type: 'choice', visible: ({ mode }) => mode === 'letters',
      label: text('Letters', 'Lettres', 'شكل الحروف'),
      help: text('Arabic letters have only one form here.', 'Les lettres arabes n’ont ici qu’une seule forme.', 'للحروف العربية هنا شكل واحد فقط.'),
      options: [
        { value: 'capital', label: text('Capital letters', 'Majuscules', 'كبيرة') },
        { value: 'small', label: text('Small letters', 'Minuscules', 'صغيرة') },
      ],
      get: ({ letters }) => letters,
      set: (config, letters) => ({ ...config, letters: letters as FlightConfig['letters'] }),
    },
    {
      id: 'table', type: 'choice', visible: ({ mode }) => mode === 'steps',
      label: text('Times table', 'Table de multiplication', 'جدول الضرب'),
      options: [{ value: '0', label: text('None', 'Aucune', 'من دون جدول') }, ...Array.from({ length: 11 }, (_, i) => ({ value: String(i + 2), label: number(i + 2) }))],
      get: ({ table }) => String(table),
      set: (config, table) => ({ ...config, table: Number(table) }),
    },
    {
      id: 'steps', type: 'multi', level: true, visible: ({ mode, table }) => mode === 'steps' && table === 0,
      label: text('Steps', 'Bonds', 'القفزات'),
      options: STEPS.map((step) => ({ value: String(step), label: signed(step) })),
      get: ({ levels }, level) => levels[level].steps.map(String),
      set: (config, steps, level) => setLevel(config, level, { steps: steps.map(Number) as FlightLevel['steps'] }),
    },
    {
      id: 'highest', type: 'number', level: true, min: 10, max: 100, step: 10, visible: ({ mode }) => mode === 'numbers',
      label: text('Highest number', 'Nombre le plus grand', 'أكبر عدد'),
      get: ({ levels }, level) => levels[level].highest,
      set: (config, highest, level) => setLevel(config, level, { highest }),
    },
    {
      id: 'backwards', type: 'toggle', level: true, visible: ({ mode, table }) => mode !== 'steps' || table > 0,
      label: text('Every second round backwards', 'Une manche sur deux à l’envers', 'جولة من كل جولتين بالعكس'),
      get: ({ levels }, level) => levels[level].backwards,
      set: (config, backwards, level) => setLevel(config, level, { backwards }),
    },
    {
      id: 'guide', type: 'toggle', level: true,
      label: text('The right cloud glows', 'Le bon nuage brille', 'الغيمة الصحيحة مضيئة'),
      help: text('From the second round on, only after a moment.', 'À partir de la deuxième manche, seulement après un moment.', 'ابتداءً من الجولة الثانية تضيء بعد لحظة.'),
      get: ({ levels }, level) => levels[level].guide,
      set: (config, guide, level) => setLevel(config, level, { guide }),
    },
    {
      id: 'clouds', type: 'number', level: true, min: 2, max: 5,
      label: text('Clouds at a time', 'Nuages à la fois', 'عدد الغيوم في كل مرة'),
      get: ({ levels }, level) => levels[level].clouds,
      set: (config, clouds, level) => setLevel(config, level, { clouds }),
    },
    {
      id: 'speed', type: 'choice', level: true,
      label: text('Wind', 'Vent', 'الريح'),
      options: [
        { value: 'slow', label: text('Gentle', 'Doux', 'هادئة') },
        { value: 'medium', label: text('Fresh', 'Frais', 'نشيطة') },
        { value: 'fast', label: text('Strong', 'Fort', 'قوية') },
      ],
      get: ({ levels }, level) => levels[level].speed,
      set: (config, speed, level) => setLevel(config, level, { speed: speed as FlightLevel['speed'] }),
    },
    {
      id: 'flags', type: 'number', level: true, min: 3, max: 10, advanced: true,
      label: text('Signs per round', 'Signes par manche', 'عدد الأعلام في كل جولة'),
      get: ({ levels }, level) => levels[level].flags,
      set: (config, flags, level) => setLevel(config, level, { flags }),
    },
    {
      id: 'craft', type: 'choice', level: true, advanced: true,
      label: text('We fly with', 'On vole en', 'نطير بـ'),
      options: [
        { value: 'balloon', label: text('A balloon', 'Montgolfière', 'منطاد') },
        { value: 'plane', label: text('A plane', 'Avion', 'طائرة') },
      ],
      get: ({ levels }, level) => levels[level].craft,
      set: (config, craft, level) => setLevel(config, level, { craft: craft as Craft }),
    },
  ],

  validate: () => [],
  plan: (config, { difficulty, rules, lang, rng }) => {
    const level = forLevel(config.levels, difficulty);
    return planFlight(config, level, rules.rounds ?? level.rounds, lang, rng);
  },
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
