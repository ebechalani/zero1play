import { forLevel, type EngineLogic, type LocalizedText, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, text } from '../kit/pictures.ts';
import { planCrowds, type EvenRound } from './crowds.ts';
import { planGroups, type MoreRound } from './groups.ts';
import { HEIGHTS, KINDS, planSigns, SUM_SIGNS, type Height, type Kind, type SignRound, type SumSign } from './sides.ts';

export const MODES = ['more', 'sign', 'even'] as const;
export type Mode = (typeof MODES)[number];

/** Several of a list, at least one, always in the order of the list. */
const zSome = <T extends string>(all: readonly T[]) =>
  z.array(z.enum(all as readonly [T, ...T[]])).min(1).max(20).transform((some) => all.filter((each) => some.includes(each)));

const zCompareConfig = z.object({
  mode: z.enum(MODES).default('more'),
  /** Things in the groups, and those that go through the doors. Without pictures they are balls. */
  items: zIds(40),
  /** What the sums on the sides of the sign are made of. */
  signs: zSome<SumSign>(SUM_SIGNS).default([...SUM_SIGNS]),
  levels: zLevels(
    {
      most: z.number().int().min(4).max(30),
      ask: z.enum(['more', 'less', 'both']),
      same: z.boolean(),
      max: z.literal([...HEIGHTS]),
      dots: z.boolean(),
      kinds: zSome<Kind>(KINDS),
      numbers: z.number().int().min(2).max(8),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { most: 5, ask: 'more', same: false, max: 10, dots: true, kinds: ['numbers'], numbers: 4, rounds: 5 },
      2: { most: 10, ask: 'less', same: true, max: 100, dots: true, kinds: ['numbers'], numbers: 6, rounds: 6 },
      3: { most: 30, ask: 'both', same: true, max: 1000, dots: true, kinds: ['numbers', 'sums'], numbers: 8, rounds: 8 },
    },
  ),
});
export type CompareConfig = z.output<typeof zCompareConfig>;
export type CompareRound = MoreRound | SignRound | EvenRound;

/** What the friend says. The board in the game repeats the first two. */
export const INSTRUCTIONS = {
  more: text('Where are there more?', 'Où y en a-t-il le plus ?', 'أَيُّ مَجْمُوعَةٍ أَكْثَرُ عَدَدًا؟'),
  less: text('Where are there fewer?', 'Où y en a-t-il le moins ?', 'أَيُّ مَجْمُوعَةٍ أَقَلُّ عَدَدًا؟'),
  both: text('More or fewer? The sign tells us.', 'Le plus ou le moins ? Regarde le panneau.', 'الْأَكْثَرُ أَمِ الْأَقَلّ؟ لِنَنْظُرْ إِلَى اللَّافِتَة.'),
  sign: text('The hungry sign opens its mouth to the bigger number.', 'Le signe gourmand ouvre la bouche vers le plus grand nombre.', 'تَفْتَحُ الْإِشَارَةُ الْجَائِعَةُ فَمَهَا نَحْوَ الْعَدَدِ الْأَكْبَر.'),
  sums: text('Which side is bigger? The hungry sign wants that one.', 'Quel côté est le plus grand ? Le signe gourmand veut celui-là.', 'أَيُّ جِهَةٍ أَكْبَر؟ الْإِشَارَةُ الْجَائِعَةُ تُرِيدُهَا.'),
  crowd: text('Two by two through the door! Is one left alone?', 'Deux par deux, on passe la porte ! Y en a-t-il un tout seul ?', 'اثْنَيْنِ اثْنَيْنِ نَحْوَ الْبَاب! هَلْ يَبْقَى وَاحِدٌ وَحْدَهُ؟'),
  number: text('Even or odd? Which door is the right one?', 'Pair ou impair ? Quelle est la bonne porte ?', 'زَوْجِيٌّ أَمْ فَرْدِيّ؟ مَا هُوَ الْبَابُ الصَّحِيح؟'),
} satisfies Record<string, LocalizedText>;

const isThing = ({ kind }: Resource) => kind === 'object' || kind === 'animal' || kind === 'shape' || kind === 'character';
const isMode = (mode: Mode) => (config: CompareConfig) => config.mode === mode;

export const compare: EngineLogic<CompareConfig, CompareRound> = {
  id: 'compare',
  version: '1.0.0',
  name: text('More, fewer or the same?', 'Plus, moins ou pareil ?', 'أَكْثَرُ أَمْ أَقَلُّ أَمْ مُتَسَاوٍ؟'),
  description: text(
    'Children compare groups of things, put <, = or > between two numbers, and send even and odd numbers through two doors.',
    'Les enfants comparent des groupes d’objets, placent <, = ou > entre deux nombres et envoient les nombres pairs et impairs par deux portes.',
    'يقارن الأطفال مجموعات من الأشياء، ويضعون > أو = أو < بين عددين، ويرسلون الأعداد الزوجية والفردية عبر بابين.',
  ),
  schema: zCompareConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zCompareConfig.parse({ ...startingConfig('compare', catalog, preset), items: resources.filter(isThing).map(({ id }) => id).slice(0, 40) }),
  instructions: ({ mode, levels }, difficulty) => {
    const { ask, kinds, max, dots } = forLevel(levels, difficulty);
    if (mode === 'more') return INSTRUCTIONS[ask];
    if (mode === 'sign') return kinds.includes('sums') ? INSTRUCTIONS.sums : INSTRUCTIONS.sign;
    return dots && max <= 20 ? INSTRUCTIONS.crowd : INSTRUCTIONS.number;
  },
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Things to compare', 'Objets à comparer', 'أشياء للمقارنة'),
      help: text('They lie in the groups or go through the doors. Without pictures, coloured balls are used.', 'Ils forment les groupes ou passent les portes. Sans image, ce sont des balles de couleur.', 'تظهر في المجموعات أو تعبر البابين. من دون صور تُستخدم كرات ملونة.'),
      kinds: ['object', 'animal', 'shape', 'character'],
      min: 0,
      max: 40,
      needs: ({ mode }) => (mode === 'sign' ? null : 0),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'more', label: text('Compare two groups', 'Comparer deux groupes', 'مقارنة مجموعتين') },
        { value: 'sign', label: text('Put <, = or > between numbers', 'Placer <, = ou > entre des nombres', 'وضع > أو = أو < بين عددين') },
        { value: 'even', label: text('Even or odd', 'Pair ou impair', 'زوجي أو فردي') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'ask', type: 'choice', level: true, visible: isMode('more'),
      label: text('Question', 'Question', 'السؤال'),
      options: [
        { value: 'more', label: text('Where are there more?', 'Où y en a-t-il le plus ?', 'أين يوجد عدد أكثر؟') },
        { value: 'less', label: text('Where are there fewer?', 'Où y en a-t-il le moins ?', 'أين يوجد عدد أقل؟') },
        { value: 'both', label: text('Sometimes one, sometimes the other', 'Tantôt l’une, tantôt l’autre', 'هذا مرة وذاك مرة') },
      ],
      get: ({ levels }, level) => levels[level].ask,
      set: (config, ask, level) => setLevel(config, level, { ask: ask as MoreRound['ask'] | 'both' }),
    },
    {
      id: 'most', type: 'number', level: true, min: 4, max: 30, visible: isMode('more'),
      label: text('Things in a group at most', 'Objets par groupe au maximum', 'أكبر عدد من الأشياء في المجموعة'),
      help: text('With more than 10, the things lie in boxes of ten.', 'Au-delà de 10, les objets sont rangés par boîtes de dix.', 'إذا زاد العدد على 10 توضع الأشياء في علب من عشرة.'),
      get: ({ levels }, level) => levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most }),
    },
    {
      id: 'same', type: 'toggle', level: true, visible: isMode('more'),
      label: text('Sometimes both have the same', 'Parfois autant des deux côtés', 'أحيانًا تتساوى المجموعتان'),
      get: ({ levels }, level) => levels[level].same,
      set: (config, same, level) => setLevel(config, level, { same }),
    },
    {
      id: 'kinds', type: 'multi', level: true, visible: isMode('sign'),
      label: text('What is compared', 'Ce que l’on compare', 'ما نقارنه'),
      options: [
        { value: 'numbers', label: text('Whole numbers', 'Nombres entiers', 'أعداد صحيحة') },
        { value: 'sums', label: text('Sums up to 50', 'Calculs jusqu’à 50', 'عمليات حتى 50') },
        { value: 'decimals', label: text('Decimal numbers', 'Nombres décimaux', 'أعداد عشرية') },
      ],
      get: ({ levels }, level) => levels[level].kinds,
      set: (config, kinds, level) => (kinds.length > 0 ? setLevel(config, level, { kinds: KINDS.filter((kind) => kinds.includes(kind)) }) : config),
    },
    {
      id: 'max', type: 'choice', level: true, visible: ({ mode }) => mode !== 'more',
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      options: HEIGHTS.map((height) => ({ value: String(height), label: text(String(height), String(height), String(height)) })),
      get: ({ levels }, level) => String(levels[level].max),
      set: (config, max, level) => setLevel(config, level, { max: Number(max) as Height }),
    },
    {
      id: 'dots', type: 'toggle', level: true, visible: ({ mode }) => mode !== 'more',
      label: text('Also show how many that is', 'Montrer aussi la quantité', 'إظهار الكمية أيضًا'),
      help: text('Up to 20, dots or things stand beside the number.', 'Jusqu’à 20, des points ou des objets accompagnent le nombre.', 'حتى 20 تظهر نقاط أو أشياء مع العدد.'),
      get: ({ levels }, level) => levels[level].dots,
      set: (config, dots, level) => setLevel(config, level, { dots }),
    },
    {
      id: 'signs', type: 'multi', visible: ({ mode, levels }) => mode === 'sign' && Object.values(levels).some(({ kinds }) => kinds.includes('sums')),
      label: text('Signs in the sums', 'Signes dans les calculs', 'إشارات العمليات'),
      options: [
        { value: 'plus', label: text('Plus (+)', 'Plus (+)', 'الجمع (+)') },
        { value: 'minus', label: text('Minus (−)', 'Moins (−)', 'الطرح (−)') },
        { value: 'times', label: text('Times (×)', 'Fois (×)', 'الضرب (×)') },
      ],
      get: ({ signs }) => signs,
      set: (config, signs) => (signs.length > 0 ? { ...config, signs: SUM_SIGNS.filter((sign) => signs.includes(sign)) } : config),
    },
    {
      id: 'numbers', type: 'number', level: true, min: 2, max: 8, visible: isMode('even'),
      label: text('Numbers in a round', 'Nombres par manche', 'عدد الأعداد في الجولة'),
      get: ({ levels }, level) => levels[level].numbers,
      set: (config, numbers, level) => setLevel(config, level, { numbers }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    if (config.mode === 'sign') return planSigns(rng, level, config.signs, count);
    const pictures = available(config.items, ctx).map(({ id }) => id);
    return config.mode === 'more' ? planGroups(rng, level, pictures, count) : planCrowds(rng, level, pictures, count);
  },

  suggest: ({ resources, catalog }) => {
    const things = resources.filter(isThing);
    if (things.length === 0) return { ideas: [], missing: [] };
    const config = (preset: Record<string, unknown>) => compare.createConfig({ resources: things, catalog, preset }) as unknown as Record<string, unknown>;
    return {
      ideas: [
        {
          id: 'compare:more', templateId: 'more-or-less', engineId: 'compare',
          title: text('Where are there more?', 'Où y en a-t-il le plus ?', 'أَيْنَ الْعَدَدُ الْأَكْبَر؟'),
          reason: text('Any two pictures make two groups to compare.', 'Deux images quelconques forment deux groupes à comparer.', 'أي صورتين تكوّنان مجموعتين للمقارنة.'),
          config: config({ mode: 'more' }),
          score: 0.55,
        },
        {
          id: 'compare:even', templateId: 'even-or-odd', engineId: 'compare',
          title: text('Two by two', 'Deux par deux', 'اثْنَيْنِ اثْنَيْن'),
          reason: text('They go through the doors in pairs, or one is left alone.', 'Ils passent les portes deux par deux, ou bien il en reste un.', 'تعبر البابين أزواجًا، أو يبقى واحد منها.'),
          config: config({ mode: 'even', levels: { 1: { rounds: 3 }, 2: { rounds: 3 }, 3: { rounds: 3 } } }),
          score: 0.4,
        },
      ],
      missing: [],
    };
  },
  // What is counted does not matter for comparing, so a theme may change it.
  retheme: (config, objectIds) => (config.mode !== 'sign' && objectIds.length > 0 ? { ...config, items: objectIds.slice(0, 40) } : null),
};
