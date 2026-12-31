import { forLevel, type Difficulty, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { planGoals, planTwentyFour, withPlus, type StonesRound } from './plan.ts';
import { planTargets, TARGET_WAYS, type TargetRound, type TargetWay } from './rings.ts';
import { SIGNS, type Sign } from './stones.ts';

export const REACH_MODES = ['goal', 'twenty-four', 'target'] as const;
export type ReachMode = (typeof REACH_MODES)[number];

/** Every one once, in the usual order. */
const zSigns = z.array(z.enum(SIGNS)).max(8).transform((list) => SIGNS.filter((sign) => list.includes(sign)));

const zReachConfig = z.object({
  mode: z.enum(REACH_MODES).default('goal'),
  levels: zLevels(
    {
      /** Signs besides plus: for a goal, and for 24. */
      signs: zSigns,
      signs24: zSigns,
      stones: z.number().int().min(3).max(5),
      upTo: z.number().int().min(10).max(200),
      way: z.enum(TARGET_WAYS),
      arrows: z.number().int().min(2).max(5),
      aim: z.number().int().min(15).max(200),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { signs: [], signs24: ['minus'], stones: 3, upTo: 20, way: 'add', arrows: 3, aim: 20, rounds: 5 },
      2: { signs: ['minus'], signs24: ['minus', 'times'], stones: 4, upTo: 50, way: 'reach', arrows: 3, aim: 25, rounds: 5 },
      3: { signs: ['minus', 'times', 'divided'], signs24: ['minus', 'times', 'divided'], stones: 5, upTo: 100, way: 'two', arrows: 4, aim: 100, rounds: 5 },
    },
  ),
});
export type ReachConfig = z.output<typeof zReachConfig>;
type Level = ReachConfig['levels'][1];

export type ReachRound = StonesRound | TargetRound;

const isGoal = ({ mode }: ReachConfig) => mode === 'goal';
const is24 = ({ mode }: ReachConfig) => mode === 'twenty-four';
const isTarget = ({ mode }: ReachConfig) => mode === 'target';

const MELT = text(
  'Melt stones together until you reach the number. Some may be left over!',
  'Fais fondre les pierres ensemble pour atteindre le nombre. Il peut en rester !',
  'نَصْهَرُ الْأَحْجَارَ مَعًا حَتَّى نَصِلَ إِلَى الْعَدَد. قَدْ يَبْقَى بَعْضُهَا!',
);
const ALL_FOUR = text(
  'Make twenty-four. Every stone has to help!',
  'Fais vingt-quatre. Chaque pierre doit servir !',
  'نَصِلُ إِلَى أَرْبَعَةٍ وَعِشْرِينَ بِكُلِّ الْأَحْجَار!',
);
const THROW: Record<TargetWay, LocalizedText> = {
  add: text('Throw your arrows, then add up the points!', 'Lance tes flèches, puis additionne les points !', 'نَرْمِي السِّهَام، ثُمَّ نَجْمَعُ النِّقَاط!'),
  reach: text('Use all your arrows and reach the number exactly!', 'Lance toutes tes flèches et fais exactement ce nombre !', 'نَرْمِي كُلَّ السِّهَامِ لِنَصِلَ إِلَى الْعَدَدِ تَمَامًا!'),
  two: text('Reach the number in two different ways!', 'Atteins le nombre de deux façons différentes !', 'نَصِلُ إِلَى الْعَدَدِ بِطَرِيقَتَيْنِ مُخْتَلِفَتَيْن!'),
};
const taskOf = ({ mode, levels }: ReachConfig, difficulty: Difficulty) => (mode === 'goal' ? MELT : mode === 'twenty-four' ? ALL_FOUR : THROW[forLevel(levels, difficulty).way]);

const EXTRA_SIGNS = [
  { value: 'minus', label: text('Minus', 'Soustractions', 'الطرح') },
  { value: 'times', label: text('Times', 'Multiplications', 'الضرب') },
  { value: 'divided', label: text('Divided by', 'Divisions', 'القسمة') },
];
const extra = (signs: string[]) => signs.filter((sign) => sign !== 'plus') as Sign[];
const SIGNS_LABEL = text('Signs besides plus', 'Opérations en plus de l’addition', 'عمليات إضافة إلى الجمع');

export const reach: EngineLogic<ReachConfig, ReachRound> = {
  id: 'reach',
  version: '1.0.0',
  name: text('Reach the number', 'Atteins le nombre', 'لِنَصِلْ إِلَى الْعَدَد'),
  description: text(
    'Children get to a number by calculating: they melt number stones together, make 24 from four numbers, or hit it with arrows. Every correct way counts.',
    'Les enfants atteignent un nombre en calculant : ils font fondre des pierres ensemble, font 24 avec quatre nombres ou visent juste avec des flèches. Toute solution correcte compte.',
    'يصل الأطفال إلى عدد بالحساب: يصهرون أحجار الأعداد معًا، أو يكوّنون 24 من أربعة أعداد، أو يصيبونه بالسهام. كل طريقة صحيحة مقبولة.',
  ),
  schema: zReachConfig,

  createConfig: ({ catalog, preset }) => zReachConfig.parse(startingConfig('reach', catalog, preset)),
  instructions: taskOf,
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'goal', label: text('Melt stones to reach a number', 'Fondre des pierres pour atteindre un nombre', 'صهر الأحجار للوصول إلى عدد') },
        { value: 'twenty-four', label: text('Make 24 from four numbers', 'Faire 24 avec quatre nombres', 'تكوين 24 من أربعة أعداد') },
        { value: 'target', label: text('Arrows on a target', 'Des flèches sur une cible', 'سهام على هدف') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as ReachMode }),
    },
    {
      id: 'stones', type: 'number', level: true, min: 3, max: 5, visible: isGoal,
      label: text('Most stones in a round', 'Nombre maximal de pierres', 'أكبر عدد من الأحجار في الجولة'),
      get: ({ levels }, level) => levels[level].stones,
      set: (config, stones, level) => setLevel(config, level, { stones }),
    },
    {
      id: 'signs', type: 'multi', level: true, visible: isGoal, label: SIGNS_LABEL, options: EXTRA_SIGNS,
      get: ({ levels }, level) => extra(levels[level].signs),
      set: (config, signs, level) => setLevel(config, level, { signs: extra(signs) }),
    },
    {
      id: 'signs24', type: 'multi', level: true, visible: is24, label: SIGNS_LABEL, options: EXTRA_SIGNS,
      get: ({ levels }, level) => extra(levels[level].signs24),
      set: (config, signs, level) => setLevel(config, level, { signs24: extra(signs) }),
    },
    {
      id: 'upTo', type: 'number', level: true, min: 10, max: 200, step: 10, visible: isGoal,
      label: text('Largest number to reach', 'Plus grand nombre à atteindre', 'أكبر عدد نصل إليه'),
      get: ({ levels }, level) => levels[level].upTo,
      set: (config, upTo, level) => setLevel(config, level, { upTo }),
    },
    {
      id: 'way', type: 'choice', level: true, visible: isTarget,
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'add', label: text('Throw, then add up', 'Lancer, puis additionner', 'الرمي ثم الجمع') },
        { value: 'reach', label: text('Reach a number exactly', 'Atteindre exactement un nombre', 'الوصول إلى عدد تمامًا') },
        { value: 'two', label: text('Reach it in two different ways', 'L’atteindre de deux façons différentes', 'الوصول إليه بطريقتين مختلفتين') },
      ],
      get: ({ levels }, level) => levels[level].way,
      set: (config, way, level) => setLevel(config, level, { way: way as TargetWay }),
    },
    {
      id: 'arrows', type: 'number', level: true, min: 2, max: 5, visible: isTarget,
      label: text('Arrows', 'Flèches', 'السهام'),
      get: ({ levels }, level) => levels[level].arrows,
      set: (config, arrows, level) => setLevel(config, level, { arrows }),
    },
    {
      id: 'aim', type: 'number', level: true, min: 15, max: 200, step: 5, visible: isTarget,
      label: text('Number to reach', 'Nombre à atteindre', 'العدد المطلوب'),
      help: text('When children only add up, this is the largest total.', 'Si les enfants additionnent seulement, c’est le plus grand total possible.', 'إذا كان الأطفال يجمعون فقط فهذا أكبر مجموع ممكن.'),
      get: ({ levels }, level) => levels[level].aim,
      set: (config, aim, level) => setLevel(config, level, { aim }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: ({ mode, levels }, { difficulty, rules, rng }) => {
    const level: Level = forLevel(levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    if (mode === 'target') return planTargets(rng, { ...level, rounds });
    if (mode === 'twenty-four') return planTwentyFour(rng, withPlus(level.signs24), rounds);
    return planGoals(rng, { stones: level.stones, signs: withPlus(level.signs), upTo: level.upTo, rounds });
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
