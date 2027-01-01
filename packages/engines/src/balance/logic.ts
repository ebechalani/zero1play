import { forLevel, type EngineLogic, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { targetsFor, text } from '../kit/pictures.ts';

/** `on` goes on where the last round ended: 1, 2, 3, and then 4, 5, 6. */
export const COUNTINGS = ['on', 'one', 'two', 'three', 'five', 'ten', 'back'] as const;
export type Counting = (typeof COUNTINGS)[number];

/** What the boards are like. Eight of every kind are in `boards.ts`, in this order. */
export const BOARD_KINDS = ['wide', 'holes', 'tricks'] as const;

const zBalanceConfig = z.object({
  mode: z.enum(['roll', 'numbers']).default('roll'),
  /** A button for tablets that can be tilted themselves. */
  tilt: z.boolean().default(true),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      boards: z.enum(BOARD_KINDS),
      pace: z.enum(['calm', 'normal', 'lively']),
      /** Numbers on the last board. The first ones have a few less. */
      count: z.number().int().min(3).max(10),
      counting: z.array(z.enum(COUNTINGS)).min(1).max(COUNTINGS.length),
    },
    {
      1: { rounds: 3, boards: 'wide', pace: 'calm', count: 4, counting: ['on'] },
      2: { rounds: 4, boards: 'holes', pace: 'normal', count: 8, counting: ['one'] },
      3: { rounds: 4, boards: 'tricks', pace: 'normal', count: 8, counting: ['two', 'back', 'five', 'ten'] },
    },
  ),
});
export type BalanceConfig = z.output<typeof zBalanceConfig>;

/** From easy to hard. The boards themselves are drawn in `boards.ts`, which only the stage loads. */
export const BOARDS_OF_A_KIND = 8;
/** How many numbers every board has room for, four boards for every level. */
export const ROOM = [4, 4, 4, 5, 10, 10, 10, 10, 8, 9, 10, 10];
const NUMBER_BOARDS_PER_LEVEL = 4;
/** Boards where the ball has to open a gate first, and those where it has to wait for a bridge. */
export const WITH_GATE = [16, 19, 22, 23];
export const WITH_BRIDGE = [18, 21];

/** Plain data only. */
export interface BalanceRound {
  /** Its place in `ROLL_BOARDS` or in `NUMBER_BOARDS`. */
  board: number;
  mirrored: boolean;
  /** The numbers in the right order. Empty without numbers. */
  row: number[];
  /** Where each of them lies: its place among the spots of the board. */
  spots: number[];
}

/** One board for every round, from the easy ones to the hard ones. */
function climb(rng: Rng, boards: number[], rounds: number, shuffle: boolean): number[] {
  return Array.from({ length: rounds }, (_, round) => {
    const [turn, turns] = [Math.floor(round / boards.length), Math.ceil(rounds / boards.length)];
    const steps = turn === turns - 1 && rounds % boards.length > 0 ? rounds % boards.length : boards.length;
    const step = round % boards.length;
    const [from, to] = [Math.floor((step * boards.length) / steps), Math.floor(((step + 1) * boards.length) / steps)];
    return shuffle ? rng.pick(boards.slice(from, to)) : boards[step]!;
  });
}

/** `after` is the last number of the round before. */
export function rowOf(counting: Counting, count: number, after: number): number[] {
  const step = { on: 1, one: 1, two: 2, three: 3, five: 5, ten: 10, back: 1 }[counting];
  const first = counting === 'on' ? after : 0;
  const row = Array.from({ length: count }, (_, i) => first + (i + 1) * step);
  return counting === 'back' ? row.reverse() : row;
}

const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);

export const balance: EngineLogic<BalanceConfig, BalanceRound> = {
  id: 'balance',
  version: '1.0.0',
  name: text('Roll the ball', 'Fais rouler la bille', 'لِنُدَحْرِجِ الْكُرَة'),
  description: text(
    'Children tilt a wooden board and lead a ball past walls and holes to the flag, or over numbers in the right order.',
    'Les enfants penchent un plateau en bois et guident une bille entre murs et trous jusqu’au drapeau, ou sur des nombres dans le bon ordre.',
    'يميل الأطفال لوحًا خشبيًا ويقودون كرة بين الجدران والحفر إلى العلم، أو فوق أعداد بالترتيب الصحيح.',
  ),
  schema: zBalanceConfig,

  createConfig: ({ catalog, preset }) => zBalanceConfig.parse(startingConfig('balance', catalog, preset)),
  instructions: ({ mode, levels }, difficulty, round) => {
    const { boards, counting } = forLevel(levels, difficulty);
    if (mode === 'roll') {
      if (round && WITH_GATE.includes(round.board)) return text('Roll over the button to open the gate, then to the flag!', 'Roule sur le bouton pour ouvrir la barrière, puis va au drapeau !', 'لِنُدَحْرِجِ الْكُرَةَ فَوْقَ الزِّرِّ لِنَفْتَحَ الْبَوَّابَة، ثُمَّ إِلَى الْعَلَم!');
      if (round && WITH_BRIDGE.includes(round.board)) return text('Wait for the bridge, then roll the ball to the flag!', 'Attends le pont, puis fais rouler la bille jusqu’au drapeau !', 'نَنْتَظِرُ الْجِسْر، ثُمَّ نُدَحْرِجُ الْكُرَةَ إِلَى الْعَلَم!');
      return boards === 'wide'
        ? text('Tilt the board and roll the ball to the flag!', 'Penche le plateau et fais rouler la bille jusqu’au drapeau !', 'لِنُمِلِ اللَّوْحَ وَنُدَحْرِجِ الْكُرَةَ إِلَى الْعَلَم!')
        : text('Roll the ball past the holes to the flag!', 'Évite les trous et fais rouler la bille jusqu’au drapeau !', 'لِنُدَحْرِجِ الْكُرَةَ إِلَى الْعَلَمِ وَنَبْتَعِدْ عَنِ الْحُفَر!');
    }
    return counting.some((way) => way !== 'on' && way !== 'one')
      ? text('Which number comes next? Roll the ball over it!', 'Quel nombre vient ensuite ? Roule dessus !', 'مَا الْعَدَدُ التَّالِي؟ لِنُدَحْرِجِ الْكُرَةَ فَوْقَه!')
      : text('Roll the ball over the numbers in the right order!', 'Fais rouler la bille sur les nombres, dans l’ordre !', 'لِنُدَحْرِجِ الْكُرَةَ فَوْقَ الْأَعْدَادِ بِالتَّرْتِيب!');
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Task', 'Consigne', 'المهمة'),
      options: [
        { value: 'roll', label: text('Reach the flag', 'Atteindre le drapeau', 'الوصول إلى العلم') },
        { value: 'numbers', label: text('Numbers in order', 'Les nombres dans l’ordre', 'الأعداد بالترتيب') },
      ],
      get: (config) => config.mode,
      set: (config, mode) => ({ ...config, mode: mode as BalanceConfig['mode'] }),
    },
    {
      id: 'boards', type: 'choice', level: true, visible: ({ mode }) => mode === 'roll',
      label: text('Boards', 'Plateaux', 'الألواح'),
      options: [
        { value: 'wide', label: text('Wide ways, hardly any holes', 'Chemins larges, presque sans trous', 'طرق واسعة بلا حفر تقريبًا') },
        { value: 'holes', label: text('Holes and corners', 'Trous et virages', 'حفر ومنعطفات') },
        { value: 'tricks', label: text('Gates, slopes and bridges', 'Barrières, pentes et ponts', 'بوابات ومنحدرات وجسور') },
      ],
      get: (config, level) => config.levels[level].boards,
      set: (config, boards, level) => setLevel(config, level, { boards: boards as (typeof BOARD_KINDS)[number] }),
    },
    {
      id: 'counting', type: 'multi', level: true, visible: ({ mode }) => mode === 'numbers',
      label: text('How to count', 'Façon de compter', 'طريقة العد'),
      options: [
        { value: 'on', label: text('1, 2, 3, then 4, 5, 6 in the next round', '1, 2, 3, puis 4, 5, 6 à la partie suivante', '1، 2، 3 ثم 4، 5، 6 في الجولة التالية') },
        { value: 'one', label: text('From 1 in every round', 'À partir de 1 à chaque partie', 'من 1 في كل جولة') },
        { value: 'two', label: text('In twos', 'De 2 en 2', 'اثنين اثنين') },
        { value: 'three', label: text('In threes', 'De 3 en 3', 'ثلاثة ثلاثة') },
        { value: 'five', label: text('In fives', 'De 5 en 5', 'خمسة خمسة') },
        { value: 'ten', label: text('In tens', 'De 10 en 10', 'عشرة عشرة') },
        { value: 'back', label: text('Backwards to 1', 'À rebours jusqu’à 1', 'تنازليًا حتى 1') },
      ],
      get: (config, level) => config.levels[level].counting,
      set: (config, counting, level) => setLevel(config, level, { counting: counting as Counting[] }),
    },
    {
      id: 'count', type: 'number', level: true, min: 3, max: 10, visible: ({ mode }) => mode === 'numbers',
      label: text('Numbers on the last board', 'Nombres sur le dernier plateau', 'الأعداد على اللوح الأخير'),
      get: (config, level) => config.levels[level].count,
      set: (config, count, level) => setLevel(config, level, { count }),
    },
    {
      id: 'pace', type: 'choice', level: true,
      label: text('Speed of the ball', 'Vitesse de la bille', 'سرعة الكرة'),
      options: [
        { value: 'calm', label: text('Slow', 'Lente', 'بطيئة') },
        { value: 'normal', label: text('Normal', 'Normale', 'عادية') },
        { value: 'lively', label: text('Fast', 'Rapide', 'سريعة') },
      ],
      get: (config, level) => config.levels[level].pace,
      set: (config, pace, level) => setLevel(config, level, { pace: pace as BalanceConfig['levels'][1]['pace'] }),
    },
    {
      id: 'tilt', type: 'toggle', advanced: true,
      label: text('Offer to tilt the tablet itself', 'Proposer de pencher la tablette elle-même', 'إتاحة إمالة الجهاز نفسه'),
      help: text(
        'A button appears on tablets and phones that notice how they are held. The joystick always works as well.',
        'Un bouton apparaît sur les tablettes et téléphones qui sentent leur inclinaison. La manette fonctionne toujours.',
        'يظهر زر على الأجهزة اللوحية والهواتف التي تستشعر ميلها. وتبقى عصا التوجيه متاحة دائمًا.',
      ),
      get: (config) => config.tilt,
      set: (config, tilt) => ({ ...config, tilt }),
    },
  ],

  validate: () => [],
  plan: (config, { difficulty, rules, rng }) => {
    const level = forLevel(config.levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    if (config.mode === 'roll') {
      const boards = range(BOARD_KINDS.indexOf(level.boards) * BOARDS_OF_A_KIND, BOARDS_OF_A_KIND);
      return climb(rng, boards, rounds, rules.shuffle).map((board) => ({ board, mirrored: rules.shuffle && rng.next() < 0.5, row: [], spots: [] }));
    }
    const kinds = targetsFor(rng, level.counting, rounds, rules.shuffle);
    let after = 0;
    let before = -1;
    return kinds.map((counting, round) => {
      const count = Math.max(3, level.count - Math.ceil(Math.min(4, rounds - 1 - round) / 2));
      const roomy = range(0, ROOM.length).filter((board) => ROOM[board]! >= count);
      // Those of this level, unless a teacher wants more numbers than they have room for.
      const own = roomy.filter((board) => Math.floor(board / NUMBER_BOARDS_PER_LEVEL) === difficulty - 1);
      const choice = own.length > 0 ? own : roomy;
      const board = rng.pick(choice.length > 1 ? choice.filter((entry) => entry !== before) : choice);
      const row = rowOf(counting, count, after);
      after = counting === 'on' ? row.at(-1)! : 0;
      // Nobody has to count further than a hundred.
      if (after + level.count > 100) after = 0;
      before = board;
      return { board, mirrored: rules.shuffle && rng.next() < 0.5, row, spots: rng.sample(range(0, ROOM[board]!), count) };
    });
  },
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
  help: () => 'tips',
};
