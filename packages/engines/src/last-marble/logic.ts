import { type EngineLogic, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';
import { text } from '../kit/pictures.ts';
import { isLost, type Game } from './nim.ts';

const MODES = ['row', 'heaps'] as const;
const LAST = ['loses', 'wins'] as const;
const FRIENDS = ['careless', 'attentive', 'strong'] as const;

const zLastMarbleConfig = z.object({
  /** One long row, or three short ones. */
  mode: z.enum(MODES).default('row'),
  last: z.enum(LAST).default('loses'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(9),
      friend: z.enum(FRIENDS),
      /** One row: so many marbles, or a few less. */
      marbles: z.number().int().min(6).max(24),
      most: z.number().int().min(2).max(5),
      /** Three rows: any number may be taken from one of them. */
      longest: z.number().int().min(3).max(8),
    },
    {
      1: { rounds: 3, friend: 'careless', marbles: 9, most: 3, longest: 3 },
      2: { rounds: 3, friend: 'attentive', marbles: 15, most: 3, longest: 5 },
      3: { rounds: 3, friend: 'strong', marbles: 21, most: 4, longest: 7 },
    },
  ),
});
export type LastMarbleConfig = z.output<typeof zLastMarbleConfig>;
type LevelConfig = LastMarbleConfig['levels'][1];

/** Plain data only. */
export interface LastMarbleRound extends MatchRound, Game {
  rows: number[];
  friend: (typeof FRIENDS)[number];
  /** Golden places show which marbles it is good to leave. */
  marked: boolean;
}

/** Everything that could lie on the table: one row, or three of which the longest is about as long as it may be. */
function tablesFor(mode: LastMarbleConfig['mode'], { marbles, most, longest }: LevelConfig): number[][] {
  if (mode === 'row') {
    const top = Math.max(marbles, 2 * most + 3);
    return Array.from({ length: most + 1 }, (_, i) => [top - i]);
  }
  const upTo = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
  // Three rows of the same length look dull. With few marbles, two may be alike.
  const isVaried = ([a, b, c]: number[]) => (longest < 5 ? a! < c! : a! < b! && b! < c!);
  return [longest - 1, longest].flatMap((c) => upTo(c).flatMap((b) => upTo(b).map((a) => [a, b, c]))).filter(isVaried);
}

/** Whoever plays well can always win: the child begins where that is possible, or the friend where it is not. */
function layTable(rng: Rng, tables: readonly number[][], game: Game, begins: MatchRound['begins']): number[] {
  return rng.shuffle(rng.pick(tables.filter((rows) => isLost(rows, game) === (begins === 'friend'))));
}

export const lastMarble: EngineLogic<LastMarbleConfig, LastMarbleRound> = {
  id: 'last-marble',
  version: '1.0.0',
  name: text('The last marble', 'La dernière bille', 'الْكُلَّةُ الْأَخِيرَة'),
  description: text(
    'A game of thinking for two: take a few marbles in turn, and watch who gets the last one. Against the friend on the screen, or against each other.',
    'Un jeu de réflexion à deux : prenez quelques billes à tour de rôle, et voyez à qui revient la dernière. Contre l’ami à l’écran, ou l’un contre l’autre.',
    'لعبة تفكير لاثنين: يأخذ كل لاعب بضع كلل في دوره، والمهم من يأخذ الأخيرة. ضد الصديق على الشاشة أو بين طفلين.',
  ),
  schema: zLastMarbleConfig,

  createConfig: ({ catalog, preset }) => zLastMarbleConfig.parse(startingConfig('last-marble', catalog, preset)),
  instructions: ({ mode, last }) => {
    if (mode === 'heaps') return last === 'loses' ? text('Do not take the very last marble!', 'Ne prends pas la toute dernière bille !', 'لَا نَأْخُذُ آخِرَ كُلَّة!') : text('Take the very last marble!', 'Prends la toute dernière bille !', 'لِنَأْخُذْ آخِرَ كُلَّة!');
    return last === 'loses' ? text('Do not take the sleepy marble!', 'Ne prends pas la bille endormie !', 'لَا نَأْخُذُ الْكُلَّةَ النَّائِمَة!') : text('Take the golden marble!', 'Attrape la bille dorée !', 'لِنَأْخُذِ الْكُلَّةَ الذَّهَبِيَّة!');
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'row', label: text('One long row', 'Une longue rangée', 'صف واحد طويل') },
        { value: 'heaps', label: text('Three rows', 'Trois rangées', 'ثلاثة صفوف') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as LastMarbleConfig['mode'] }),
    },
    {
      id: 'last', type: 'choice',
      label: text('The last marble', 'La dernière bille', 'الكلة الأخيرة'),
      options: [
        { value: 'loses', label: text('Whoever takes it loses', 'Qui la prend perd', 'من يأخذها يخسر') },
        { value: 'wins', label: text('Whoever takes it wins', 'Qui la prend gagne', 'من يأخذها يفوز') },
      ],
      get: ({ last }) => last,
      set: (config, last) => ({ ...config, last: last as LastMarbleConfig['last'] }),
    },
    {
      id: 'friend', type: 'choice', level: true,
      label: text('How the friend plays', 'Niveau de l’ami', 'مستوى الصديق'),
      options: [
        { value: 'careless', label: text('Carelessly', 'Distrait', 'شارد الذهن') },
        { value: 'attentive', label: text('Misses something now and then', 'Se trompe parfois', 'يخطئ أحيانًا') },
        { value: 'strong', label: text('Knows the trick', 'Connaît l’astuce', 'يعرف الحيلة') },
      ],
      get: (config, level) => config.levels[level].friend,
      set: (config, friend, level) => setLevel(config, level, { friend: friend as LastMarbleRound['friend'] }),
    },
    {
      id: 'marbles', type: 'number', level: true, min: 6, max: 24,
      label: text('Marbles at most', 'Billes au maximum', 'أكبر عدد من الكلل'),
      visible: ({ mode }) => mode === 'row',
      get: (config, level) => config.levels[level].marbles,
      set: (config, marbles, level) => setLevel(config, level, { marbles }),
    },
    {
      id: 'most', type: 'number', level: true, min: 2, max: 5,
      label: text('Marbles to take at most', 'Billes à prendre au plus', 'أكبر عدد يؤخذ في الدور'),
      visible: ({ mode }) => mode === 'row',
      get: (config, level) => config.levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most }),
    },
    {
      id: 'longest', type: 'number', level: true, min: 3, max: 8,
      label: text('Marbles in the longest row', 'Billes dans la plus longue rangée', 'عدد الكلل في أطول صف'),
      visible: ({ mode }) => mode === 'heaps',
      get: (config, level) => config.levels[level].longest,
      set: (config, longest, level) => setLevel(config, level, { longest }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 9,
      label: text('Matches', 'Parties', 'عدد المباريات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: () => [],
  plan: ({ mode, last, levels }, { rng, difficulty, rules }) => {
    const level = levels[difficulty];
    const most = mode === 'row' ? level.most : level.longest;
    const tables = tablesFor(mode, level);
    return planMatches(rng, rules.rounds ?? level.rounds, difficulty).map((round, index) => ({
      ...round,
      rows: layTable(rng, tables, { most, last }, round.begins),
      most,
      last,
      friend: level.friend,
      // First they are looked for, then they are shown. On the last level everybody has to know them.
      marked: mode === 'row' && difficulty === 2 && index > 0,
    }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: () => 'tips',
  printable: () => false,
};
