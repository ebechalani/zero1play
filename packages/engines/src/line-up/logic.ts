import { type Difficulty, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';

const MODES = ['three', 'four'] as const;
const FRIENDS = ['careless', 'attentive', 'strong'] as const;
type Mode = (typeof MODES)[number];

const zLineUpConfig = z.object({
  mode: z.enum(MODES).default('three'),
  levels: zLevels(
    {
      /** Matches. Null: as many as fit the game. */
      rounds: z.number().int().min(1).max(9).nullable(),
      friend: z.enum(FRIENDS),
      /** Only for four in a row. There is always one row less than there are columns. */
      cols: z.number().int().min(5).max(8),
    },
    { 1: { rounds: null, friend: 'careless', cols: 6 }, 2: { rounds: null, friend: 'attentive', cols: 7 }, 3: { rounds: null, friend: 'strong', cols: 7 } },
  ),
});
export type LineUpConfig = z.output<typeof zLineUpConfig>;

/** Plain data only. */
export interface LineUpRound extends MatchRound {
  mode: Mode;
  cols: number;
  rows: number;
  friend: (typeof FRIENDS)[number];
}

const MATCHES: Record<Mode, Record<Difficulty, number>> = { three: { 1: 3, 2: 3, 3: 3 }, four: { 1: 1, 2: 2, 3: 2 } };
const matchesOf = ({ mode, levels }: LineUpConfig, level: Difficulty) => levels[level].rounds ?? MATCHES[mode][level];

export const lineUp: EngineLogic<LineUpConfig, LineUpRound> = {
  id: 'line-up',
  version: '1.0.0',
  name: text('In a row', 'Pions alignés', 'قِطَعٌ فِي صَفّ'),
  description: text(
    'A board game for two: put your pieces in a row before the other one does. Against the friend on the screen, or against each other.',
    'Un jeu de plateau à deux : alignez vos pions avant l’autre. Contre l’ami à l’écran, ou l’un contre l’autre.',
    'لعبة لوحية لاثنين: من يصفّ قطعه أولًا يفوز. ضد الصديق على الشاشة أو بين طفلين.',
  ),
  schema: zLineUpConfig,

  createConfig: ({ catalog, preset }) => zLineUpConfig.parse(startingConfig('line-up', catalog, preset)),
  instructions: ({ mode }) =>
    mode === 'four'
      ? text('Get four in a row!', 'Aligne quatre pions !', 'لِنَصُفَّ أَرْبَعَ قِطَع!')
      : text('Get three in a row!', 'Aligne trois pions !', 'لِنَصُفَّ ثَلَاثَ قِطَع!'),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'three', label: text('Three in a row', 'Trois en ligne', 'ثلاثة في صف') },
        { value: 'four', label: text('Four in a row', 'Quatre en ligne', 'أربعة في صف') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'friend', type: 'choice', level: true,
      label: text('How the friend plays', 'Niveau de l’ami', 'مستوى الصديق'),
      options: [
        { value: 'careless', label: text('Carelessly', 'Distrait', 'شارد الذهن') },
        { value: 'attentive', label: text('Misses something now and then', 'Se trompe parfois', 'يخطئ أحيانًا') },
        { value: 'strong', label: text('As well as it can', 'Joue de son mieux', 'يلعب بأفضل ما يستطيع') },
      ],
      get: (config, level) => config.levels[level].friend,
      set: (config, friend, level) => setLevel(config, level, { friend: friend as LineUpRound['friend'] }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 9,
      label: text('Matches', 'Parties', 'عدد المباريات'),
      get: matchesOf,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'cols', type: 'number', level: true, advanced: true, min: 5, max: 8,
      label: text('Columns', 'Colonnes', 'عدد الأعمدة'),
      visible: ({ mode }) => mode === 'four',
      get: (config, level) => config.levels[level].cols,
      set: (config, cols, level) => setLevel(config, level, { cols }),
    },
  ],
  validate: () => [],
  plan: (config, { rng, difficulty, rules }) => {
    const { mode, levels } = config;
    const { friend, cols } = levels[difficulty];
    const size = mode === 'three' ? { cols: 3, rows: 3 } : { cols, rows: cols - 1 };
    return planMatches(rng, rules.rounds ?? matchesOf(config, difficulty), difficulty).map((round) => ({ ...round, mode, ...size, friend }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: () => 'tips',
  printable: () => false,
};
