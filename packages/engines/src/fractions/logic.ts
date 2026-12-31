import { forLevel, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { LOOKS, type Look } from './amounts.ts';
import { ASKS, planMake, planName, planSame, planSums, planTenths, type Ask, type FractionsRound, type Limits } from './rounds.ts';

export const FRACTIONS_MODES = ['make', 'name', 'same', 'tenths', 'tenths-plus', 'tenths-minus', 'tenths-both'] as const;
export type FractionsMode = (typeof FRACTIONS_MODES)[number];

/** Every one once, in the usual order. */
const zSeveral = <T extends string>(all: readonly [T, ...T[]]) => z.array(z.enum(all)).min(1).max(20).transform((list) => all.filter((one) => (list as string[]).includes(one)));

const zFractionsConfig = z.object({
  mode: z.enum(FRACTIONS_MODES).default('make'),
  looks: zSeveral(LOOKS).default([...LOOKS]),
  asks: zSeveral(ASKS).default([...ASKS]),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      parts: z.number().int().min(2).max(12),
      above: z.boolean(),
      finer: z.boolean(),
      cards: z.number().int().min(3).max(6),
      isBare: z.boolean(),
      wholes: z.number().int().min(1).max(5),
    },
    {
      1: { rounds: 5, parts: 4, above: false, finer: false, cards: 3, isBare: false, wholes: 1 },
      2: { rounds: 6, parts: 8, above: false, finer: false, cards: 4, isBare: false, wholes: 3 },
      3: { rounds: 6, parts: 12, above: true, finer: true, cards: 6, isBare: true, wholes: 5 },
    },
  ),
});
export type FractionsConfig = z.output<typeof zFractionsConfig>;
export type { FractionsRound };

const isIn = (...modes: FractionsMode[]) => ({ mode }: FractionsConfig) => modes.includes(mode);
const TENTHS: FractionsMode[] = ['tenths', 'tenths-plus', 'tenths-minus', 'tenths-both'];

const INSTRUCTIONS: Record<FractionsMode, LocalizedText> = {
  make: text('Colour as many parts as the fraction says!', 'Colorie autant de parts que le dit la fraction !', 'لِنُلَوِّنِ الْأَجْزَاءَ كَمَا يَقُولُ الْكَسْر!'),
  name: text('What fraction is coloured?', 'Quelle fraction est coloriée ?', 'مَا الْكَسْرُ الْمُلَوَّن؟'),
  same: text('Let’s compare the amounts!', 'Comparons les parts !', 'لِنُقَارِنْ بَيْنَ الْأَجْزَاء!'),
  tenths: text('Ten slices make one whole bar!', 'Dix tranches font une barre entière !', 'عَشْرُ شَرَائِحَ تَصْنَعُ قَالَبًا كَامِلًا!'),
  'tenths-plus': text('How much is it together?', 'Combien cela fait-il ensemble ?', 'كَمْ يُصْبِحُ الْمَجْمُوع؟'),
  'tenths-minus': text('How much is left?', 'Combien en reste-t-il ?', 'كَمْ يَبْقَى؟'),
  'tenths-both': text('Put together or take away: how much is it?', 'On ajoute ou on enlève : combien ça fait ?', 'نَجْمَعُ أَوْ نَطْرَح: كَمِ النَّاتِج؟'),
};
const FIND_THE_TWINS = text('Which two are the same amount?', 'Lesquelles sont égales ?', 'أَيُّ اثْنَيْنِ مُتَسَاوِيَان؟');
const FIND_THE_MOST = text('Which one is the most?', 'Où y en a-t-il le plus ?', 'أَيُّهَا الْأَكْبَر؟');

export const fractions: EngineLogic<FractionsConfig, FractionsRound> = {
  id: 'fractions',
  version: '1.0.0',
  name: text('Fractions', 'Les fractions', 'الْكُسُور'),
  description: text(
    'Children colour parts of cakes, chocolate, windows and flowers, name fractions, compare them, and put ten slices together to one whole.',
    'Les enfants colorient des parts de gâteau, de chocolat, de fenêtre ou de fleur, nomment et comparent des fractions, et réunissent dix tranches en une barre entière.',
    'يلوّن الأطفال أجزاء من كعكة أو شوكولاتة أو نافذة أو زهرة، ويسمّون الكسور ويقارنونها، ويجمعون عشر شرائح في قالب كامل.',
  ),
  schema: zFractionsConfig,

  createConfig: ({ catalog, preset }) => zFractionsConfig.parse(startingConfig('fractions', catalog, preset)),
  instructions: ({ mode, asks }) => (mode === 'same' && asks.length === 1 ? (asks[0] === 'same' ? FIND_THE_TWINS : FIND_THE_MOST) : INSTRUCTIONS[mode]),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'make', label: text('Colour a fraction', 'Colorier une fraction', 'تلوين كسر') },
        { value: 'name', label: text('Name a fraction', 'Nommer une fraction', 'تسمية كسر') },
        { value: 'same', label: text('Compare fractions', 'Comparer des fractions', 'مقارنة الكسور') },
        { value: 'tenths', label: text('Tenths: lay and read', 'Dixièmes : poser et lire', 'الأعشار: تركيب وقراءة') },
        { value: 'tenths-plus', label: text('Add tenths', 'Ajouter des dixièmes', 'جمع الأعشار') },
        { value: 'tenths-minus', label: text('Subtract tenths', 'Soustraire des dixièmes', 'طرح الأعشار') },
        { value: 'tenths-both', label: text('Add and subtract tenths', 'Ajouter et soustraire des dixièmes', 'جمع الأعشار وطرحها') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as FractionsMode }),
    },
    {
      id: 'looks', type: 'multi', visible: isIn('make', 'name', 'same'),
      label: text('What is divided', 'Ce que l’on partage', 'ما نقسمه'),
      help: text('Not everything can have every number of parts. Then there is a cake.', 'Tout ne se partage pas en n’importe quel nombre de parts. Dans ce cas, il y a un gâteau.', 'لا يمكن تقسيم كل شيء إلى أي عدد من الأجزاء. عندئذ تظهر كعكة.'),
      options: [
        { value: 'cake', label: text('Cake', 'Gâteau', 'كعكة') },
        { value: 'chocolate', label: text('Bar of chocolate', 'Tablette de chocolat', 'لوح شوكولاتة') },
        { value: 'window', label: text('Window', 'Fenêtre', 'نافذة') },
        { value: 'flower', label: text('Flower (not for comparing)', 'Fleur (sauf pour comparer)', 'زهرة (ليست للمقارنة)') },
      ],
      get: ({ looks }) => looks,
      set: (config, looks) => (looks.length > 0 ? { ...config, looks: looks as Look[] } : config),
    },
    {
      id: 'asks', type: 'multi', visible: isIn('same'),
      label: text('Questions', 'Questions', 'الأسئلة'),
      options: [
        { value: 'same', label: text('Which two are the same amount?', 'Lesquelles sont égales ?', 'أي اثنين متساويان؟') },
        { value: 'more', label: text('Which one is the most?', 'Laquelle est la plus grande ?', 'أيها الأكبر؟') },
      ],
      get: ({ asks }) => asks,
      set: (config, asks) => (asks.length > 0 ? { ...config, asks: asks as Ask[] } : config),
    },
    {
      id: 'parts', type: 'number', level: true, min: 2, max: 12, visible: isIn('make', 'name', 'same'),
      label: text('Most parts of a whole', 'Nombre maximal de parts', 'أكبر عدد من الأجزاء'),
      help: text('12 means: up to twelfths. Comparing always goes up to sixths at least.', '12 signifie : jusqu’aux douzièmes. Pour comparer, on va toujours au moins jusqu’aux sixièmes.', '12 تعني: حتى جزء من اثني عشر. المقارنة تصل دائمًا إلى الأسداس على الأقل.'),
      get: ({ levels }, level) => levels[level].parts,
      set: (config, parts, level) => setLevel(config, level, { parts }),
    },
    {
      id: 'finer', type: 'toggle', level: true, visible: isIn('make', 'name'),
      label: text('Other names of the same amount', 'Fractions égales', 'كسور متساوية'),
      help: text('For example two thirds of a cake with six parts. It needs four parts at least.', 'Par exemple deux tiers d’un gâteau de six parts. Il faut au moins quatre parts.', 'مثل ثلثي كعكة من ستة أجزاء. يلزم أربعة أجزاء على الأقل.'),
      get: ({ levels }, level) => levels[level].finer,
      set: (config, finer, level) => setLevel(config, level, { finer }),
    },
    {
      id: 'above', type: 'toggle', level: true, visible: isIn('make', 'name'),
      label: text('More than one whole', 'Plus d’une unité', 'أكثر من واحد كامل'),
      help: text('For example five quarters.', 'Par exemple cinq quarts.', 'مثل خمسة أرباع.'),
      get: ({ levels }, level) => levels[level].above,
      set: (config, above, level) => setLevel(config, level, { above }),
    },
    {
      id: 'cards', type: 'number', level: true, min: 3, max: 6, visible: isIn('same'),
      label: text('Cards to choose from', 'Cartes proposées', 'عدد البطاقات'),
      get: ({ levels }, level) => levels[level].cards,
      set: (config, cards, level) => setLevel(config, level, { cards }),
    },
    {
      id: 'isBare', type: 'toggle', level: true, visible: isIn('same'),
      label: text('Numbers without pictures', 'Nombres sans images', 'أعداد من دون صور'),
      help: text('The light bulb shows the pictures.', 'L’ampoule fait apparaître les images.', 'المصباح يُظهر الصور.'),
      get: ({ levels }, level) => levels[level].isBare,
      set: (config, isBare, level) => setLevel(config, level, { isBare }),
    },
    {
      id: 'wholes', type: 'number', level: true, min: 1, max: 5, visible: isIn(...TENTHS),
      label: text('Numbers up to', 'Nombres jusqu’à', 'الأعداد حتى'),
      get: ({ levels }, level) => levels[level].wholes,
      set: (config, wholes, level) => setLevel(config, level, { wholes }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: ({ mode, looks, asks, levels }, { difficulty, rules, rng }) => {
    const level = forLevel(levels, difficulty);
    const limits: Limits = { ...level, rounds: rules.rounds ?? level.rounds };
    if (mode === 'make') return planMake(rng, limits, looks);
    if (mode === 'name') return planName(rng, limits, looks);
    if (mode === 'same') return planSame(rng, limits, looks, asks);
    if (mode === 'tenths') return planTenths(rng, limits);
    return planSums(rng, limits, mode === 'tenths-both' ? ['plus', 'minus'] : [mode === 'tenths-plus' ? 'plus' : 'minus']);
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
