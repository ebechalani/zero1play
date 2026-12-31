import { forLevel, type EngineLogic, type Resource, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text, tooFew } from '../kit/pictures.ts';
import { makePuzzle, type Gaps, type Operations, type Wish } from './make.ts';
import type { Puzzle } from './think.ts';

const SIGNS = ['pictures', 'shapes', 'numbers'] as const;
/** Rows of the board. Two numbers: the first rounds are smaller than the last ones. */
const BOARDS = ['4', '4-6', '6', '6-9', '9'] as const;
const CAGE_BOARDS = ['3', '3-4', '4', '4-5', '5'] as const;
const GAPS = ['few', 'some', 'many'] as const;
const OPERATIONS = ['plus', 'plus-minus', 'all'] as const;
export type Signs = (typeof SIGNS)[number];

/** Fewer pictures than this fill no board. With six of them it can have six rows. */
const FEWEST = 4;
const MOST_PICTURES = 12;

const zSudokuConfig = z.object({
  signs: z.enum(SIGNS).default('pictures'),
  items: zIds(MOST_PICTURES),
  /** Coloured groups of squares with a sum, instead of blocks. Always with numbers. */
  cages: z.boolean().default(false),
  levels: zLevels(
    {
      board: z.enum(BOARDS),
      gaps: z.enum(GAPS),
      cageBoard: z.enum(CAGE_BOARDS),
      operations: z.enum(OPERATIONS),
      rounds: z.number().int().min(1).max(10),
    },
    {
      1: { board: '4', gaps: 'few', cageBoard: '3', operations: 'plus', rounds: 4 },
      2: { board: '4-6', gaps: 'some', cageBoard: '4', operations: 'plus', rounds: 4 },
      3: { board: '6-9', gaps: 'many', cageBoard: '4-5', operations: 'all', rounds: 3 },
    },
  ),
});
export type SudokuConfig = z.output<typeof zSudokuConfig>;

/** Plain data only. */
export interface SudokuRound {
  puzzle: Puzzle;
  /** Instead of nine rows, where the squares would be too small for a finger. */
  smaller: Puzzle | null;
  signs: Signs;
  /** With pictures: which one stands for sign 1, for sign 2 and so on. */
  items: string[];
  /** A worksheet invents more of the same kind. */
  wish: Wish;
  seed: number;
}

/** The fewest and the most gaps. */
const OPEN: Record<number, Record<Gaps, [from: number, to: number]>> = {
  4: { few: [4, 6], some: [9, 10], many: [10, 12] },
  6: { few: [9, 13], some: [16, 19], many: [21, 24] },
  9: { few: [24, 30], some: [36, 42], many: [44, 48] },
};
const OPEN_WITH_CAGES: Record<number, Record<Operations, [from: number, to: number]>> = {
  3: { plus: [5, 8], 'plus-minus': [5, 8], all: [5, 8] },
  4: { plus: [10, 13], 'plus-minus': [12, 14], all: [13, 15] },
  5: { plus: [16, 19], 'plus-minus': [17, 20], all: [19, 22] },
};

const hasPictures = ({ signs, cages }: SudokuConfig) => signs === 'pictures' && !cages;

/** The number of rows, round by round: the bigger boards come last. */
function sizesOf(board: string, rounds: number, most: number): number[] {
  const [small, big = small] = board.split('-').map(Number);
  return Array.from({ length: rounds }, (_, round) => Math.min(most, round < Math.ceil(rounds / 2) ? small : big));
}

const between = ([from, to]: [number, number], share: number) => Math.round(from + (to - from) * share);

/** What each round asks for. The gaps become more from one board to the next of the same size. */
function wishesOf(sizes: number[], gaps: Gaps, operations: Operations | null): Wish[] {
  return sizes.map((size, round) => {
    const same = sizes.filter((other) => other === size).length;
    const share = same === 1 ? 0.5 : sizes.slice(0, round).filter((other) => other === size).length / (same - 1);
    return { size, gaps, operations, open: between(operations ? OPEN_WITH_CAGES[size][operations] : OPEN[size][gaps], share) };
  });
}

/** Pictures for one board: all of them once in a while. */
const choose = (rng: Rng, pictures: Resource[], size: number, shuffle: boolean) =>
  (shuffle ? rng.sample(pictures, size) : pictures.slice(0, size)).map(({ id }) => id);

const FIRST_WORDS = {
  pictures: text('Which picture is missing? Each one comes once in every row.', 'Quelle image manque ? Pas deux fois la même par ligne.', 'مَا الصُّورَةُ النَّاقِصَة؟ لَا تَتَكَرَّرُ صُورَةٌ فِي الصَّفِّ نَفْسِه.'),
  shapes: text('Which shape is missing? Each one comes once in every row.', 'Quelle forme manque ? Pas deux fois la même par ligne.', 'مَا الشَّكْلُ النَّاقِص؟ لَا يَتَكَرَّرُ شَكْلٌ فِي الصَّفِّ نَفْسِه.'),
  numbers: text('Which number is missing? Each one comes once in every row.', 'Quel nombre manque ? Pas deux fois le même par ligne.', 'مَا الْعَدَدُ النَّاقِص؟ لَا يَتَكَرَّرُ عَدَدٌ فِي الصَّفِّ نَفْسِه.'),
};
const WORDS = {
  pictures: text('Each picture goes once into every row, column and block.', 'Pas deux fois la même image par ligne, colonne ou bloc.', 'لَا تَتَكَرَّرُ صُورَةٌ فِي صَفٍّ أَوْ عَمُودٍ أَوْ مُرَبَّع.'),
  shapes: text('Each shape goes once into every row, column and block.', 'Pas deux fois la même forme par ligne, colonne ou bloc.', 'لَا يَتَكَرَّرُ شَكْلٌ فِي صَفٍّ أَوْ عَمُودٍ أَوْ مُرَبَّع.'),
  numbers: text('Each number goes once into every row, column and block.', 'Pas deux fois le même nombre par ligne, colonne ou bloc.', 'لَا يَتَكَرَّرُ عَدَدٌ فِي صَفٍّ أَوْ عَمُودٍ أَوْ مُرَبَّع.'),
};
const CAGE_WORDS = {
  sum: text('No number twice in a line. Each colour adds up to its small number.', 'Pas deux fois le même nombre par ligne. Chaque couleur a son petit nombre pour somme.', 'لَا يَتَكَرَّرُ عَدَدٌ فِي صَفٍّ أَوْ عَمُود. وَمَجْمُوعُ كُلِّ لَوْنٍ هُوَ عَدَدُهُ الصَّغِير.'),
  any: text('No number twice in a line. Calculate: each colour makes its small number.', 'Pas deux fois le même nombre par ligne. Calcule : chaque couleur donne son petit nombre.', 'لَا يَتَكَرَّرُ عَدَدٌ فِي صَفٍّ أَوْ عَمُود. وَكُلُّ لَوْنٍ يُعْطِي عَدَدَهُ الصَّغِير.'),
};

const rows = (n: string) => text(`${n} × ${n}`, `${n} × ${n}`, `${n} × ${n}`);
const growing = (from: string, to: string) => text(`First ${from} × ${from}, then ${to} × ${to}`, `D’abord ${from} × ${from}, puis ${to} × ${to}`, `${from} × ${from} أولًا، ثم ${to} × ${to}`);
const boardOptions = (boards: readonly string[]) =>
  boards.map((value) => {
    const [small, big] = value.split('-');
    return { value, label: big ? growing(small, big) : rows(small) };
  });

export const sudoku: EngineLogic<SudokuConfig, SudokuRound> = {
  id: 'sudoku',
  version: '1.0.0',
  name: text('Sudoku', 'Sudoku', 'سُودُوكُو'),
  description: text(
    'Every row, every column and every block holds each sign once. With pictures, shapes or numbers, or with groups of squares that make a sum.',
    'Chaque ligne, chaque colonne et chaque bloc contient chaque signe une seule fois. Avec des images, des formes ou des nombres, ou avec des groupes de cases à calculer.',
    'يحتوي كل صف وكل عمود وكل مربع على كل رمز مرة واحدة. بالصور أو الأشكال أو الأعداد، أو بمجموعات خانات لها ناتج حسابي.',
  ),
  schema: zSudokuConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zSudokuConfig.parse({ ...startingConfig('sudoku', catalog, preset), items: resources.filter(isPicture).slice(0, MOST_PICTURES).map(({ id }) => id) }),
  instructions: (config, difficulty) => {
    const { board, gaps, operations } = forLevel(config.levels, difficulty);
    if (config.cages) return CAGE_WORDS[operations === 'plus' ? 'sum' : 'any'];
    return (board === '4' && gaps === 'few' ? FIRST_WORDS : WORDS)[config.signs];
  },
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text(
        'Four pictures fill a board with 4 rows, six a board with 6 rows. Choose some that are easy to tell apart.',
        'Quatre images remplissent une grille de 4 lignes, six une grille de 6 lignes. Choisissez des images faciles à distinguer.',
        'أربع صور تملأ لوحًا من 4 صفوف، وست صور لوحًا من 6 صفوف. اختر صورًا يسهل التمييز بينها.',
      ),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: FEWEST,
      max: MOST_PICTURES,
      needs: (config) => (hasPictures(config) ? FEWEST : null),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'cages', type: 'toggle',
      label: text('Calculate as well', 'Avec des calculs', 'مع عمليات حسابية'),
      help: text(
        'Coloured groups of squares make a number together. There are no blocks then, and the signs are numbers.',
        'Des groupes de cases colorées donnent un résultat. Il n’y a alors pas de blocs, et les signes sont des nombres.',
        'مجموعات خانات ملونة لها ناتج معًا. عندها لا توجد مربعات داخلية، وتكون الرموز أعدادًا.',
      ),
      get: ({ cages }) => cages,
      set: (config, cages) => ({ ...config, cages }),
    },
    {
      id: 'signs', type: 'choice',
      label: text('Signs', 'Signes', 'الرموز'),
      visible: ({ cages }) => !cages,
      options: [
        { value: 'pictures', label: text('Pictures', 'Images', 'صور') },
        { value: 'shapes', label: text('Shapes', 'Formes', 'أشكال') },
        { value: 'numbers', label: text('Numbers', 'Nombres', 'أعداد') },
      ],
      get: ({ signs }) => signs,
      set: (config, signs) => ({ ...config, signs: signs as Signs }),
    },
    {
      id: 'board', type: 'choice', level: true,
      label: text('Size of the board', 'Taille de la grille', 'حجم اللوح'),
      help: text(
        'Pictures and shapes have at most 6 rows. On a small telephone, 9 × 9 becomes 6 × 6.',
        'Avec des images ou des formes, la grille a 6 lignes au plus. Sur un petit téléphone, 9 × 9 devient 6 × 6.',
        'مع الصور والأشكال لا يزيد اللوح على 6 صفوف. وعلى الهاتف الصغير يصبح لوح 9 × 9 لوح 6 × 6.',
      ),
      visible: ({ cages }) => !cages,
      options: boardOptions(BOARDS),
      get: (config, level) => config.levels[level].board,
      set: (config, board, level) => setLevel(config, level, { board: board as (typeof BOARDS)[number] }),
    },
    {
      id: 'gaps', type: 'choice', level: true,
      label: text('Empty squares', 'Cases vides', 'الخانات الفارغة'),
      visible: ({ cages }) => !cages,
      options: [
        { value: 'few', label: text('Few: each can be filled at once', 'Peu : chacune se trouve tout de suite', 'قليلة: يمكن ملء كل منها فورًا') },
        { value: 'some', label: text('Some: one leads to the next', 'Moyen : l’une mène à l’autre', 'متوسطة: كل خانة تقود إلى التالية') },
        { value: 'many', label: text('Many: for good thinkers', 'Beaucoup : pour bien réfléchir', 'كثيرة: لمن يحب التفكير') },
      ],
      get: (config, level) => config.levels[level].gaps,
      set: (config, gaps, level) => setLevel(config, level, { gaps: gaps as Gaps }),
    },
    {
      id: 'cageBoard', type: 'choice', level: true,
      label: text('Size of the board', 'Taille de la grille', 'حجم اللوح'),
      visible: ({ cages }) => cages,
      options: boardOptions(CAGE_BOARDS),
      get: (config, level) => config.levels[level].cageBoard,
      set: (config, cageBoard, level) => setLevel(config, level, { cageBoard: cageBoard as (typeof CAGE_BOARDS)[number] }),
    },
    {
      id: 'operations', type: 'choice', level: true,
      label: text('Calculations', 'Calculs', 'العمليات'),
      visible: ({ cages }) => cages,
      options: [
        { value: 'plus', label: text('Plus', 'Additions', 'الجمع') },
        { value: 'plus-minus', label: text('Plus and minus', 'Additions et soustractions', 'الجمع والطرح') },
        { value: 'all', label: text('Plus, minus and times', 'Additions, soustractions et multiplications', 'الجمع والطرح والضرب') },
      ],
      get: (config, level) => config.levels[level].operations,
      set: (config, operations, level) => setLevel(config, level, { operations: operations as Operations }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 10,
      label: text('Puzzles', 'Grilles', 'عدد الألواح'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config, ctx) => (hasPictures(config) ? tooFew(config.items, ctx, FEWEST) : []),
  plan: (config, { rng, rules, difficulty, resource }) => {
    const pictures = hasPictures(config) ? available(config.items, { resource }) : [];
    if (hasPictures(config) && pictures.length < FEWEST) return [];
    const { board, gaps, cageBoard, operations, rounds } = forLevel(config.levels, difficulty);
    const signs = config.cages ? 'numbers' : config.signs;
    const most = signs === 'numbers' ? 9 : signs === 'shapes' || pictures.length >= 6 ? 6 : 4;
    const sizes = sizesOf(config.cages ? cageBoard : board, rules.rounds ?? rounds, most);
    return wishesOf(sizes, gaps, config.cages ? operations : null).map((wish) => ({
      puzzle: makePuzzle(rng, wish),
      smaller: wish.size === 9 ? makePuzzle(rng, { ...wish, size: 6, open: OPEN[6][gaps][1] }) : null,
      signs,
      items: signs === 'pictures' ? choose(rng, pictures, wish.size, rules.shuffle) : [],
      wish,
      seed: rng.int(1, 999_999),
    }));
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length < FEWEST) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'sudoku:pictures', templateId: 'picture-sudoku', engineId: 'sudoku',
          title: text('Picture sudoku', 'Sudoku en images', 'سُودُوكُو الصُّوَر'),
          reason: text('Four different pictures fill a sudoku.', 'Quatre images différentes remplissent un sudoku.', 'أربع صور مختلفة تملأ لوح سودوكو.'),
          config: sudoku.createConfig({ resources: pictures, catalog, preset: { signs: 'pictures' } }) as unknown as Record<string, unknown>,
          score: 0.4,
        },
      ],
      missing: [],
    };
  },
  retheme: (config, objectIds) => (hasPictures(config) && objectIds.length >= FEWEST ? { ...config, items: objectIds.slice(0, MOST_PICTURES) } : null),
};
