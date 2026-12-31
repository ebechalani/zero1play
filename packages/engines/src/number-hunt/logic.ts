import { forLevel, type Difficulty, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { canMake, planGardens, type GardenRound } from './plan.ts';
import { RULES, SIGNS, type Rule, type Sign } from './stones.ts';

export type { GardenRound } from './plan.ts';

/** Columns and rows of a garden that lies. */
export const SIZES = ['5x4', '6x4', '6x5', '7x5', '7x6'] as const;
type GardenSize = (typeof SIZES)[number];
const TABLES = Array.from({ length: 11 }, (_, i) => i + 2);
/** Numbers with at least five factors. */
const WHOLES = [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 54, 56, 60, 64, 72, 80, 84, 90, 96, 100];
/** Results that can be made with every kind of sum. */
const TARGETS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24, 25, 30, 36, 40, 50];

const zChosen = (allowed: readonly number[]) =>
  z.array(z.number().int().refine((value) => allowed.includes(value))).min(1).max(allowed.length).transform((list) => [...new Set(list)].sort((a, b) => a - b));

const zNumberHuntConfig = z.object({
  rule: z.enum(RULES).default('equal'),
  levels: zLevels(
    {
      size: z.enum(SIZES),
      signs: z.array(z.enum(SIGNS)).min(1).max(8).transform((list) => SIGNS.filter((sign) => list.includes(sign))),
      upTo: z.number().int().min(10).max(100),
      target: z.number().int().min(0).max(50),
      tables: zChosen(TABLES),
      wholes: zChosen(WHOLES),
      primesUpTo: z.number().int().min(30).max(100),
      snail: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { size: '5x4', signs: ['plus'], upTo: 10, target: 0, tables: [2, 5, 10], wholes: [12, 16, 18, 20], primesUpTo: 30, snail: false, rounds: 3 },
      2: { size: '6x5', signs: ['plus', 'minus'], upTo: 20, target: 0, tables: [3, 4, 6], wholes: [24, 28, 30, 32], primesUpTo: 60, snail: false, rounds: 3 },
      3: { size: '7x6', signs: ['plus', 'minus', 'times', 'divided'], upTo: 100, target: 0, tables: [7, 8, 9, 12], wholes: [36, 40, 42, 48, 60], primesUpTo: 100, snail: true, rounds: 3 },
    },
  ),
});
export type NumberHuntConfig = z.output<typeof zNumberHuntConfig>;

const isSum = ({ rule }: NumberHuntConfig) => rule === 'equal' || rule === 'not-equal';

const INSTRUCTIONS: Record<Rule, LocalizedText> = {
  equal: text('Stones that make this number turn into flowers!', 'Les pierres qui font ce nombre deviennent des fleurs !', 'الْحِجَارَةُ الَّتِي تُسَاوِي هٰذَا الْعَدَدَ تَصِيرُ أَزْهَارًا!'),
  'not-equal': text('Stones that do not make this number turn into flowers!', 'Les pierres qui ne font pas ce nombre deviennent des fleurs !', 'الْحِجَارَةُ الَّتِي لَا تُسَاوِي هٰذَا الْعَدَدَ تَصِيرُ أَزْهَارًا!'),
  multiples: text('Multiples turn into flowers!', 'Les multiples deviennent des fleurs !', 'الْمُضَاعَفَاتُ تَصِيرُ أَزْهَارًا!'),
  factors: text('Numbers that divide this one turn into flowers!', 'Les nombres qui divisent celui-ci deviennent des fleurs !', 'الْأَعْدَادُ الَّتِي تَقْسِمُ هٰذَا الْعَدَدَ تَصِيرُ أَزْهَارًا!'),
  primes: text('Prime numbers turn into flowers!', 'Les nombres premiers deviennent des fleurs !', 'الْأَعْدَادُ الْأَوَّلِيَّةُ تَصِيرُ أَزْهَارًا!'),
};

const same = (value: number | string) => text(String(value), String(value), String(value));
const sizeOption = (size: GardenSize) => {
  const [cols, rows] = size.split('x').map(Number);
  return { value: size, label: text(`${cols * rows} stones`, `${cols * rows} pierres`, `عدد الحجارة: ${cols * rows}`) };
};
const levelOf = ({ levels }: NumberHuntConfig, level: Difficulty) => levels[level];

export const numberHunt: EngineLogic<NumberHuntConfig, GardenRound> = {
  id: 'number-hunt',
  version: '1.0.0',
  name: text('Number hunt', 'Chasse aux nombres', 'صَيْدُ الْأَعْدَاد'),
  description: text(
    'Children walk through a garden of numbers and collect all those that fit a rule: a result, multiples, factors or prime numbers. Nobody hurries them, and nothing can be lost.',
    'Les enfants se promènent dans un jardin de nombres et cueillent tous ceux qui suivent une règle : un résultat, des multiples, des diviseurs ou des nombres premiers. Rien ne presse et rien ne se perd.',
    'يتجول الأطفال في حديقة من الأعداد ويجمعون كل ما يوافق القاعدة: ناتجًا أو مضاعفات أو قواسم أو أعدادًا أولية. لا شيء يستعجلهم ولا يخسرون شيئًا.',
  ),
  schema: zNumberHuntConfig,

  createConfig: ({ catalog, preset }) => zNumberHuntConfig.parse(startingConfig('number-hunt', catalog, preset)),
  instructions: ({ rule }) => INSTRUCTIONS[rule],
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'rule', type: 'choice',
      label: text('What children look for', 'Ce que les enfants cherchent', 'ما يبحث عنه الأطفال'),
      options: [
        { value: 'equal', label: text('Everything that makes 8', 'Tout ce qui fait 8', 'كل ما يساوي 8') },
        { value: 'not-equal', label: text('Everything that does not make 8', 'Tout ce qui ne fait pas 8', 'كل ما لا يساوي 8') },
        { value: 'multiples', label: text('Multiples', 'Des multiples', 'المضاعفات') },
        { value: 'factors', label: text('Factors', 'Des diviseurs', 'القواسم') },
        { value: 'primes', label: text('Prime numbers', 'Des nombres premiers', 'الأعداد الأولية') },
      ],
      get: ({ rule }) => rule,
      set: (config, rule) => ({ ...config, rule: rule as Rule }),
    },
    {
      id: 'signs', type: 'multi', level: true, visible: isSum,
      label: text('Kinds of sums', 'Opérations', 'العمليات'),
      options: [
        { value: 'plus', label: text('Plus', 'Additions', 'الجمع') },
        { value: 'minus', label: text('Minus', 'Soustractions', 'الطرح') },
        { value: 'times', label: text('Times', 'Multiplications', 'الضرب') },
        { value: 'divided', label: text('Divided by', 'Divisions', 'القسمة') },
      ],
      get: (config, level) => levelOf(config, level).signs,
      set: (config, signs, level) => (signs.length > 0 ? setLevel(config, level, { signs: SIGNS.filter((sign): sign is Sign => signs.includes(sign)) }) : config),
    },
    {
      id: 'target', type: 'choice', level: true, visible: isSum,
      label: text('Number on the sign', 'Nombre sur le panneau', 'العدد على اللوحة'),
      options: [{ value: '0', label: text('A new one in every garden', 'Un nouveau dans chaque jardin', 'عدد جديد في كل حديقة') }, ...TARGETS.map((value) => ({ value: String(value), label: same(value) }))],
      get: (config, level) => String(levelOf(config, level).target),
      set: (config, target, level) => setLevel(config, level, { target: Number(target) }),
    },
    {
      id: 'upTo', type: 'number', level: true, min: 10, max: 100, step: 5, visible: isSum,
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      get: (config, level) => levelOf(config, level).upTo,
      set: (config, upTo, level) => setLevel(config, level, { upTo }),
    },
    {
      id: 'tables', type: 'multi', level: true, visible: ({ rule }) => rule === 'multiples',
      label: text('Multiples of', 'Multiples de', 'مضاعفات العدد'),
      options: TABLES.map((value) => ({ value: String(value), label: same(value) })),
      get: (config, level) => levelOf(config, level).tables.map(String),
      set: (config, tables, level) => (tables.length > 0 ? setLevel(config, level, { tables: tables.map(Number) }) : config),
    },
    {
      id: 'wholes', type: 'multi', level: true, visible: ({ rule }) => rule === 'factors',
      label: text('Numbers to divide', 'Nombres à diviser', 'الأعداد التي نقسمها'),
      options: WHOLES.map((value) => ({ value: String(value), label: same(value) })),
      get: (config, level) => levelOf(config, level).wholes.map(String),
      set: (config, wholes, level) => (wholes.length > 0 ? setLevel(config, level, { wholes: wholes.map(Number) }) : config),
    },
    {
      id: 'primesUpTo', type: 'number', level: true, min: 30, max: 100, step: 10, visible: ({ rule }) => rule === 'primes',
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      get: (config, level) => levelOf(config, level).primesUpTo,
      set: (config, primesUpTo, level) => setLevel(config, level, { primesUpTo }),
    },
    {
      id: 'size', type: 'choice', level: true,
      label: text('Size of the garden', 'Taille du jardin', 'حجم الحديقة'),
      options: SIZES.map(sizeOption),
      get: (config, level) => levelOf(config, level).size,
      set: (config, size, level) => setLevel(config, level, { size: size as GardenSize }),
    },
    {
      id: 'snail', type: 'toggle', level: true,
      label: text('A sleepy snail', 'Un escargot endormi', 'حلزون نعسان'),
      help: text('It strolls over the garden and covers a stone for a while. It never takes anything away.', 'Il se promène dans le jardin et cache une pierre un moment. Il ne prend jamais rien.', 'يتجول في الحديقة ويغطي حجرًا لبعض الوقت. لا يأخذ شيئًا أبدًا.'),
      get: (config, level) => levelOf(config, level).snail,
      set: (config, snail, level) => setLevel(config, level, { snail }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Gardens', 'Jardins', 'عدد الحدائق'),
      get: (config, level) => levelOf(config, level).rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config, { difficulty }) => {
    const level = forLevel(config.levels, difficulty);
    if (!isSum(config) || canMake(level)) return [];
    const { target } = level;
    return [
      {
        level: 'warning',
        message: text(
          `These kinds of sums never make ${target}, so there will be plus sums as well. Choose another number, or more kinds of sums.`,
          `Ces opérations ne font jamais ${target} : des additions s’y ajouteront. Choisissez un autre nombre ou d’autres opérations.`,
          `هذه العمليات لا تعطي ${target} أبدًا، لذلك ستظهر مسائل جمع أيضًا. اختر عددًا آخر أو عمليات أخرى.`,
        ),
      },
    ];
  },
  plan: ({ rule, levels }, { difficulty, rules, rng }) => {
    const { size, snail, rounds, ...level } = forLevel(levels, difficulty);
    const [cols, rows] = size.split('x').map(Number);
    return planGardens(rng, { ...level, rule, cols, rows, hasSnail: snail }, rules.rounds ?? rounds, rules.shuffle);
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
