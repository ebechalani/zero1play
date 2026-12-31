import { createRng, forLevel, type ConfigIssue, type Difficulty, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { inventSums } from './invent.ts';
import { COLUMN_MODES, readSum, WAYS, type ColumnMode, type Sum, type Way } from './sum.ts';

const zColumnsConfig = z.object({
  mode: z.enum(COLUMN_MODES).default('plus'),
  way: z.enum(WAYS).default('regroup'),
  /** Sums of the teacher, one in each line. Without any the game invents them. */
  own: z.array(z.string().max(24)).max(20).default([]),
  levels: zLevels(
    {
      digits: z.number().int().min(2).max(4),
      carry: z.boolean(),
      three: z.boolean(),
      guided: z.boolean(),
      blocks: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { digits: 2, carry: false, three: false, guided: true, blocks: true, rounds: 4 },
      2: { digits: 3, carry: true, three: false, guided: true, blocks: true, rounds: 4 },
      3: { digits: 4, carry: true, three: true, guided: false, blocks: false, rounds: 4 },
    },
  ),
});
export type ColumnsConfig = z.output<typeof zColumnsConfig>;
export type ColumnsLevel = ColumnsConfig['levels'][1];

export interface ColumnsRound extends Sum {
  way: Way;
  /** Column by column from the ones. Otherwise in any order, and notes are up to the child. */
  guided: boolean;
  /** Blocks beside the sum show what happens. */
  blocks: boolean;
  /** For more sums of the same kind on paper. */
  seed: number;
}

export const ownSums = ({ own }: ColumnsConfig): Sum[] => own.flatMap((line) => readSum(line) ?? []);

/** What the game invents at a level, also for the worksheet. */
export const moreSums = ({ mode }: ColumnsConfig, level: ColumnsLevel, difficulty: Difficulty, seed: number, count: number): Sum[] =>
  inventSums(createRng(seed), { mode, digits: level.digits, carry: level.carry, three: level.three, isHard: difficulty === 3 }, count);

const INSTRUCTIONS: Record<ColumnMode, LocalizedText> = {
  plus: text('Let’s add, column by column!', 'On additionne, colonne par colonne !', 'لِنَجْمَعْ عَمُودًا بَعْدَ عَمُود!'),
  minus: text('Let’s take away, column by column!', 'On soustrait, colonne par colonne !', 'لِنَطْرَحْ عَمُودًا بَعْدَ عَمُود!'),
  times: text('Let’s multiply, column by column!', 'On multiplie, colonne par colonne !', 'لِنَضْرِبْ عَمُودًا بَعْدَ عَمُود!'),
};
const isInvented = ({ own }: ColumnsConfig) => !own.some((line) => line.trim());

type Setting = EngineLogic<ColumnsConfig, ColumnsRound>['settings'][number];
const toggle = (id: 'carry' | 'three' | 'guided' | 'blocks', label: LocalizedText, visible?: Setting['visible']): Setting => ({
  id, type: 'toggle', level: true, label, visible,
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value }),
});
const amount = (id: 'digits' | 'rounds', min: number, max: number, label: LocalizedText): Setting => ({
  id, type: 'number', level: true, min, max, label, visible: isInvented,
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value }),
});

export const columns: EngineLogic<ColumnsConfig, ColumnsRound> = {
  id: 'columns',
  version: '1.0.0',
  name: text('Sums in columns', 'Calculs posés', 'الْحِسَابُ الْعَمُودِيّ'),
  description: text(
    'Children write sums digit under digit, column by column from the ones. Blocks beside them show how ten ones become a ten, or how a ten breaks into ones.',
    'Les enfants posent des opérations, colonne par colonne, en partant des unités. À côté, des cubes montrent comment dix unités font une dizaine, ou comment une dizaine se casse en unités.',
    'يحسب الأطفال كتابيًا، رقمًا تحت رقم، عمودًا بعد عمود من الآحاد. وتُظهر المكعبات إلى جانبهم كيف تصبح عشرة آحاد عشرةً واحدة، أو كيف تتفكك العشرة إلى آحاد.',
  ),
  schema: zColumnsConfig,

  createConfig: ({ catalog, preset }) => zColumnsConfig.parse(startingConfig('columns', catalog, preset)),
  instructions: (config) => {
    const modes = new Set(ownSums(config).map(({ mode }) => mode));
    if (modes.size > 1) return text('Let’s calculate, column by column!', 'On calcule, colonne par colonne !', 'لِنَحْسُبْ عَمُودًا بَعْدَ عَمُود!');
    return INSTRUCTIONS[[...modes][0] ?? config.mode];
  },
  resourceIds: () => [],

  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice', visible: isInvented,
      label: text('Kind of sum', 'Opération', 'نوع العملية'),
      options: [
        { value: 'plus', label: text('Adding', 'Addition', 'الجمع') },
        { value: 'minus', label: text('Taking away', 'Soustraction', 'الطرح') },
        { value: 'times', label: text('Multiplying by one digit', 'Multiplication par un chiffre', 'الضرب في رقم واحد') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as ColumnMode }),
    },
    {
      id: 'way', type: 'choice', visible: (config) => (isInvented(config) ? config.mode === 'minus' : ownSums(config).some(({ mode }) => mode === 'minus')),
      label: text('When the digit above is too small', 'Quand le chiffre du haut est trop petit', 'عندما يكون الرقم الأعلى أصغر'),
      help: text('Choose the way that you teach.', 'Choisissez la méthode que vous enseignez.', 'اختاروا الطريقة التي تعلّمونها.'),
      options: [
        { value: 'regroup', label: text('Break a ten into ten ones', 'Casser une dizaine en dix unités', 'تفكيك عشرة إلى عشرة آحاد') },
        { value: 'add', label: text('Add ten above and one ten below', 'Ajouter dix en haut et une dizaine en bas', 'إضافة عشرة في الأعلى وعشرة في الأسفل') },
      ],
      get: ({ way }) => way,
      set: (config, way) => ({ ...config, way: way as Way }),
    },
    {
      id: 'own', type: 'lines', lines: 20, letters: 24,
      label: text('Your own sums', 'Vos propres opérations', 'عمليات من اختياركم'),
      help: text(
        'One in each line, with up to four digits. Leave it empty, and the game invents sums.',
        'Une par ligne, avec quatre chiffres au plus. Laissez vide, et le jeu en invente.',
        'عملية واحدة في كل سطر، بأربعة أرقام على الأكثر. إذا بقي المكان فارغًا تبتكر اللعبة العمليات.',
      ),
      example: text('345 + 278', '345 + 278', '345 + 278'),
      get: ({ own }) => own,
      set: (config, own) => ({ ...config, own }),
    },
    amount('digits', 2, 4, text('Most digits', 'Nombre de chiffres au plus', 'أكبر عدد من الأرقام')),
    toggle('carry', text('With carrying or borrowing', 'Avec retenues', 'مع حمل أو استلاف'), isInvented),
    toggle('three', text('Sometimes three numbers', 'Parfois trois nombres', 'ثلاثة أعداد أحيانًا'), (config) => isInvented(config) && config.mode === 'plus'),
    toggle('guided', text('The game leads from column to column', 'Le jeu guide de colonne en colonne', 'ترشد اللعبة الطفل من عمود إلى عمود')),
    toggle('blocks', text('Blocks show what happens', 'Des cubes montrent ce qui se passe', 'مكعبات توضّح ما يحدث')),
    amount('rounds', 1, 20, text('Number of sums', 'Nombre d’opérations', 'عدد العمليات')),
  ],

  validate: ({ own }) =>
    own.filter((line) => line.trim() && !readSum(line)).map((line): ConfigIssue => ({
      level: own.some((other) => readSum(other)) ? 'warning' : 'error',
      message: text(
        `“${line}” cannot be written in columns. Try something like 345 + 278, 52 − 17 or 24 × 3.`,
        `« ${line} » ne peut pas être posé. Écrivez par exemple 345 + 278, 52 − 17 ou 24 × 3.`,
        `لا يمكن كتابة «${line}» عموديًا. اكتبوا مثلًا 345 + 278 أو 52 − 17 أو 24 × 3.`,
      ),
    })),

  plan: (config, { difficulty, rules, rng }) => {
    const level = forLevel(config.levels, difficulty);
    const own = ownSums(config);
    if (!isInvented(config) && own.length === 0) return [];
    const count = rules.rounds ?? (own.length || level.rounds);
    const order = rules.shuffle ? rng.shuffle(own) : own;
    const sums = own.length > 0 ? Array.from({ length: count }, (_, i) => order[i % order.length]) : moreSums(config, level, difficulty, rng.int(1, 2 ** 31 - 1), count);
    return sums.map((sum) => ({ ...sum, way: config.way, guided: level.guided, blocks: level.blocks, seed: rng.int(1, 2 ** 31 - 1) }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
