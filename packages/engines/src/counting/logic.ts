import { formatNumber, forLevel, type Difficulty, type EngineLogic, type PlanContext } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, targetsFor, text, tooFew } from '../kit/pictures.ts';

export const COUNTING_MODES = ['count', 'collect', 'add', 'subtract'] as const;
export const zCountingConfig = z
  .object({
    /** Things to count. */
    objects: zIds(),
    /** Choose how many there are, collect a given number, put two groups together, or take some away. */
    mode: z.enum(COUNTING_MODES).default('count'),
    layout: z.enum(['scattered', 'rows', 'dice']).default('scattered'),
    levels: zLevels(
      {
        min: z.number().int().min(0).max(30),
        max: z.number().int().min(1).max(30),
        choices: z.number().int().min(2).max(6),
        rounds: z.number().int().min(1).max(20),
      },
      { 1: { min: 1, max: 5, choices: 3, rounds: 5 }, 2: { min: 3, max: 10, choices: 4, rounds: 6 }, 3: { min: 8, max: 20, choices: 4, rounds: 7 } },
    ),
  })
  .transform((config) => {
    // The largest number is never below the smallest, whichever was changed last.
    const levels = { ...config.levels };
    for (const n of [1, 2, 3] as const) if (levels[n].max <= levels[n].min) levels[n] = { ...levels[n], max: Math.min(30, levels[n].min + 1), min: Math.min(levels[n].min, 29) };
    return { ...config, levels };
  });
export type CountingConfig = z.output<typeof zCountingConfig>;

export interface CountingRound {
  mode: CountingConfig['mode'];
  layout: CountingConfig['layout'];
  resourceId: string;
  /** The right answer. */
  answer: number;
  /** One group for counting, two for adding (3 and 2), and for taking away: how many there are and how many leave. */
  parts: number[];
  /** Numbers to choose from. Empty when collecting. */
  choices: number[];
  /** The number to collect, in the digits of the child. */
  goal: string;
  /** How many objects lie ready when collecting. */
  supply: number;
  /** Places scattered objects the same way every time. */
  seed: number;
}

/** The lowest limits that make sense: nobody collects nothing, and a sum has something in both groups. */
const LOWEST = { count: { min: 0, max: 1 }, collect: { min: 1, max: 2 }, add: { min: 2, max: 3 }, subtract: { min: 0, max: 2 } };

/** The smallest and the largest number of a level. In a sum they are what there is altogether, or at first. */
function limits({ mode, levels }: CountingConfig, difficulty: Difficulty) {
  const { min, max } = forLevel(levels, difficulty);
  return { min: Math.max(min, LOWEST[mode].min), max: Math.max(max, LOWEST[mode].max) };
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Numbers in a row around the answer, never below zero. The right one may stand at every place, so that no place gives it away. */
function numberChoices(rng: PlanContext['rng'], answer: number, count: number, max: number): number[] {
  // A little more than the largest number is fine. Much more would be new to a child.
  const last = Math.max(max + 2, count - 1);
  const first = rng.int(Math.max(0, answer - count + 1), Math.min(answer, last - count + 1));
  return range(first, first + count - 1);
}

type Sum = Pick<CountingRound, 'answer' | 'parts'>;

/** Everything that can be put together, or taken away. */
function sums(mode: 'add' | 'subtract', { min, max }: { min: number; max: number }): Sum[] {
  if (mode === 'add') return range(min, max).flatMap((total) => range(1, total - 1).map((first) => ({ answer: total, parts: [first, total - first] })));
  // Only where a teacher allows zero may all of them leave. More than ten would take too long.
  const stays = Math.min(min, 1);
  return range(Math.max(min, stays + 1), max).flatMap((total) => range(1, Math.min(total - stays, 10)).map((leaving) => ({ answer: total - leaving, parts: [total, leaving] })));
}

/** Every answer once before any comes twice, and no sum twice before all were there. */
function drawSums({ rng, rules }: PlanContext, all: Sum[], rounds: number): Sum[] {
  const answers = [...new Set(all.map(({ answer }) => answer))].sort((a, b) => a - b);
  const piles = (rules.shuffle ? rng.shuffle(answers) : answers).map((answer) => rng.shuffle(all.filter((sum) => sum.answer === answer)));
  const turns = range(1, Math.max(...piles.map(({ length }) => length))).flatMap((turn) => piles.flatMap((pile) => pile.slice(turn - 1, turn)));
  return targetsFor(rng, turns, rounds, false);
}

export const counting: EngineLogic<CountingConfig, CountingRound> = {
  id: 'counting',
  version: '1.0.0',
  name: text('Counting', 'Compter', 'الْعَدّ'),
  description: text('Count things, collect a number of them, add and take away.', 'Compter des objets, en ramasser un certain nombre, ajouter et enlever.', 'عدّ الأشياء واجمع عددًا منها وأضف واطرح.'),
  schema: zCountingConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zCountingConfig.parse({
      ...startingConfig('counting', catalog, preset),
      objects: resources.filter((resource) => ['object', 'animal', 'shape', 'symbol', 'character'].includes(resource.kind)).map((resource) => resource.id),
    }),
  instructions: ({ mode }, _difficulty, round) =>
    ({
      count: text('How many are there? Count them.', 'Combien y en a-t-il ? Compte-les.', 'نَعُدُّهَا: كَمْ عَدَدُهَا؟'),
      collect: round
        ? text(`Put ${round.goal} into the basket.`, `Mets-en ${round.goal} dans le panier.`, `نَضَعُ ${round.goal} فِي السَّلَّة.`)
        : text('Collect the right number.', 'Ramasse le bon nombre d’objets.', 'نَضَعُ الْعَدَدَ الْمَطْلُوبَ فِي السَّلَّة.'),
      add: text('How many are there altogether?', 'Combien y en a-t-il en tout ?', 'كَمْ عَدَدُهَا جَمِيعًا؟'),
      subtract: text('Some go away. How many are left?', 'Il y en a qui s’en vont. Combien en reste-t-il ?', 'بَعْضُهَا يَذْهَب. كَمْ يَبْقَى؟'),
    })[mode],
  resourceIds: (config) => config.objects,

  slots: [
    {
      id: 'objects',
      label: text('Things to count', 'Objets à compter', 'أشياء للعدّ'),
      help: text('Each round uses one of these pictures.', 'Chaque manche utilise une de ces images.', 'تستخدم كل جولة إحدى هذه الصور.'),
      kinds: ['object', 'animal', 'shape', 'symbol', 'character'],
      min: 1,
      max: 40,
      get: (config) => config.objects,
      set: (config, objects) => ({ ...config, objects }),
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'count', label: text('Count and choose the number', 'Compter et choisir le nombre', 'العدّ واختيار العدد') },
        { value: 'collect', label: text('Collect a number of things', 'Ramasser le bon nombre d’objets', 'جمع عدد من الأشياء') },
        { value: 'add', label: text('Put two groups together', 'Réunir deux groupes', 'ضمّ مجموعتين') },
        { value: 'subtract', label: text('Take some away', 'Enlever des objets', 'أخذ بعضها') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as CountingConfig['mode'] }),
    },
    {
      id: 'min',
      type: 'number',
      level: true,
      label: text('Smallest number', 'Plus petit nombre', 'أصغر عدد'),
      min: 0,
      max: 29,
      get: (config, level) => limits(config, level).min,
      set: (config, min, level) => setLevel(config, level, { min, max: Math.max(min + 1, config.levels[level].max) }),
    },
    {
      id: 'max',
      type: 'number',
      level: true,
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      min: 1,
      max: 30,
      get: (config, level) => limits(config, level).max,
      set: (config, max, level) => setLevel(config, level, { max, min: Math.min(max - 1, config.levels[level].min) }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 20,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'choices',
      type: 'number',
      level: true,
      advanced: true,
      label: text('Numbers to choose from', 'Nombres proposés', 'الأعداد المعروضة'),
      visible: (config) => config.mode !== 'collect',
      min: 2,
      max: 6,
      get: (config, level) => config.levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
    {
      id: 'layout',
      type: 'choice',
      advanced: true,
      label: text('Arrangement', 'Disposition', 'الترتيب'),
      visible: (config) => config.mode === 'count',
      options: [
        { value: 'scattered', label: text('Scattered', 'Dispersés', 'متناثرة') },
        { value: 'rows', label: text('In rows', 'En rangées', 'في صفوف') },
        { value: 'dice', label: text('In groups of five', 'Par groupes de cinq', 'في مجموعات من خمسة') },
      ],
      get: (config) => config.layout,
      set: (config, value) => ({ ...config, layout: value as CountingConfig['layout'] }),
    },
  ],

  validate: (config, ctx) => tooFew(config.objects, ctx, 1, 'objects'),
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const { mode, layout } = config;
    const objects = available(config.objects, ctx);
    if (objects.length === 0) return [];
    const level = forLevel(config.levels, difficulty);
    const { min, max } = limits(config, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    const pictures = targetsFor(rng, objects, rounds, rules.shuffle);
    const numbers =
      mode === 'add' || mode === 'subtract'
        ? drawSums(ctx, sums(mode, { min, max }), rounds)
        : targetsFor(rng, range(min, max), rounds, rules.shuffle).map((answer): Sum => ({ answer, parts: [answer] }));
    return numbers.map(({ answer, parts }, round): CountingRound => ({
      mode,
      layout,
      resourceId: pictures[round].id,
      seed: rng.int(1, 2 ** 31 - 1),
      answer,
      parts,
      goal: mode === 'collect' ? formatNumber(answer, ctx.lang, ctx.numerals) : '',
      choices: mode === 'collect' ? [] : numberChoices(rng, answer, level.choices, max),
      supply: mode === 'collect' ? answer + rng.int(2, 4) : mode === 'subtract' ? parts[0] : answer,
    }));
  },

  suggest: ({ resources, catalog }) => {
    const objects = resources.filter((resource) => ['object', 'animal', 'shape'].includes(resource.kind));
    if (objects.length === 0) return { ideas: [], missing: [] };
    const config = (mode: CountingConfig['mode']) => counting.createConfig({ resources: objects, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    const reason = text('Any picture can be counted.', 'On peut compter n’importe quelle image.', 'يمكن عدّ أي صورة.');
    return {
      ideas: [
        { id: 'counting:count', templateId: 'count-objects', engineId: 'counting', title: text('How many?', 'Combien ?', 'كَمْ عَدَدُهَا؟'), reason, config: config('count'), score: 0.8 },
        { id: 'counting:collect', templateId: 'count-tap', engineId: 'counting', title: text('Collect them', 'Ramasse-les', 'لِنَجْمَعْهَا'), reason, config: config('collect'), score: 0.6 },
        { id: 'counting:add', templateId: 'first-additions', engineId: 'counting', title: text('Altogether', 'En tout', 'الْمَجْمُوع'), reason, config: config('add'), score: 0.4 },
      ],
      missing: [],
    };
  },
  // What is counted does not matter for learning to count, so a theme may change it.
  retheme: (config, objectIds) => (objectIds.length > 0 ? { ...config, objects: objectIds.slice(0, 40) } : null),
};
