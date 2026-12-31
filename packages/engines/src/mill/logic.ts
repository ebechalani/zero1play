import { forLevel, type Difficulty, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';
import { text } from '../kit/pictures.ts';
import { BOARDS, type BoardName } from './board.ts';

const FRIENDS = ['careless', 'attentive', 'strong'] as const;
type Friend = (typeof FRIENDS)[number];

const zMillConfig = z.object({
  levels: zLevels(
    {
      board: z.enum(BOARDS),
      friend: z.enum(FRIENDS),
      /** Matches. Null: as many as fit the board. */
      rounds: z.number().int().min(1).max(9).nullable(),
      /** Lines with two pieces and a gap shine. */
      shows: z.boolean(),
      /** On the smallest board nobody may begin in the middle, or whoever begins can always win. */
      lid: z.boolean(),
    },
    {
      1: { board: 'three', friend: 'careless', rounds: null, shows: true, lid: false },
      2: { board: 'six', friend: 'attentive', rounds: null, shows: false, lid: true },
      3: { board: 'nine', friend: 'strong', rounds: null, shows: false, lid: true },
    },
  ),
  /** With nine pieces: whoever has only three left may jump. */
  flies: z.boolean().default(true),
  /** One sentence about the past, at the end. */
  history: z.boolean().default(false),
});
export type MillConfig = z.output<typeof zMillConfig>;

/** Plain data only. */
export interface MillRound extends MatchRound {
  board: BoardName;
  friend: Friend;
  shows: boolean;
  lid: boolean;
  flies: boolean;
}

/** Many short matches, or one long one. */
const MATCHES: Record<BoardName, Record<Difficulty, number>> = { three: { 1: 3, 2: 3, 3: 4 }, six: { 1: 1, 2: 2, 3: 2 }, nine: { 1: 1, 2: 1, 3: 1 } };
const matchesOf = ({ levels }: MillConfig, level: Difficulty) => levels[level].rounds ?? MATCHES[levels[level].board][level];
const hasBoard = ({ levels }: MillConfig, board: BoardName) => ([1, 2, 3] as const).some((level) => levels[level].board === board);

export const mill: EngineLogic<MillConfig, MillRound> = {
  id: 'mill',
  version: '1.0.0',
  name: text('The mill', 'Le jeu du moulin', 'لُعْبَةُ الطَّاحُونَة'),
  description: text(
    'Nine men’s morris, and two smaller boards to begin with. Three pieces in a line make a mill. Against the friend on the screen, or between two children.',
    'Le jeu du moulin, avec deux plateaux plus petits pour commencer. Trois pions alignés forment un moulin. Contre l’ami à l’écran, ou entre deux enfants.',
    'لعبة الطاحونة، مع لوحتين أصغر للبداية. ثلاث قطع على خط واحد تصنع طاحونة. ضد الصديق على الشاشة أو بين طفلين.',
  ),
  schema: zMillConfig,

  createConfig: ({ catalog, preset }) => zMillConfig.parse(startingConfig('mill', catalog, preset)),
  instructions: ({ levels }, difficulty) =>
    forLevel(levels, difficulty).board === 'three'
      ? text('Get three in a line!', 'Aligne trois pions !', 'لِنَصُفَّ ثَلَاثَ قِطَع!')
      : text('Three in a line, and you take a piece!', 'Aligne trois pions, et prends un pion !', 'نَصُفُّ ثَلَاثَ قِطَعٍ، ثُمَّ نَأْخُذُ قِطْعَة!'),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'board', type: 'choice', level: true,
      label: text('Board', 'Plateau', 'اللوحة'),
      options: [
        { value: 'three', label: text('Small: 3 pieces per player', 'Petit : 3 pions par joueur', 'صغيرة: 3 قطع لكل لاعب') },
        { value: 'six', label: text('Two squares: 6 pieces per player', 'Deux carrés : 6 pions par joueur', 'مربعان: 6 قطع لكل لاعب') },
        { value: 'nine', label: text('Three squares: 9 pieces per player', 'Trois carrés : 9 pions par joueur', 'ثلاثة مربعات: 9 قطع لكل لاعب') },
      ],
      get: (config, level) => config.levels[level].board,
      set: (config, board, level) => setLevel(config, level, { board: board as BoardName }),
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
      set: (config, friend, level) => setLevel(config, level, { friend: friend as Friend }),
    },
    {
      id: 'shows', type: 'toggle', level: true,
      label: text('Lines with two pieces and a gap shine', 'Éclairer les lignes où il ne manque qu’un pion', 'إضاءة الخطوط التي تنقصها قطعة واحدة'),
      get: (config, level) => config.levels[level].shows,
      set: (config, shows, level) => setLevel(config, level, { shows }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 9,
      label: text('Matches', 'Parties', 'عدد المباريات'),
      get: matchesOf,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'lid', type: 'toggle', level: true, advanced: true,
      label: text('Small board: nobody begins in the middle', 'Petit plateau : ne pas commencer au milieu', 'اللوحة الصغيرة: لا يبدأ أحد في الوسط'),
      visible: (config) => hasBoard(config, 'three'),
      get: (config, level) => config.levels[level].lid,
      set: (config, lid, level) => setLevel(config, level, { lid }),
    },
    {
      id: 'flies', type: 'toggle', advanced: true,
      label: text('With nine pieces: the last three may jump anywhere', 'Avec neuf pions : les trois derniers peuvent sauter partout', 'مع تسع قطع: يمكن للقطع الثلاث الأخيرة أن تقفز إلى أي مكان'),
      visible: (config) => hasBoard(config, 'nine'),
      get: ({ flies }) => flies,
      set: (config, flies) => ({ ...config, flies }),
    },
    {
      id: 'history', type: 'toggle', advanced: true,
      label: text('End with a sentence about the history of the game', 'Finir par une phrase sur l’histoire du jeu', 'جملة عن تاريخ اللعبة في النهاية'),
      get: ({ history }) => history,
      set: (config, history) => ({ ...config, history }),
    },
  ],
  validate: () => [],
  plan: (config, { rng, difficulty, rules }) => {
    const { board, friend, shows, lid } = config.levels[difficulty];
    return planMatches(rng, rules.rounds ?? matchesOf(config, difficulty), difficulty).map((round) => ({
      ...round, board, friend, shows, lid: board === 'three' && lid, flies: board === 'nine' && config.flies,
    }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: () => 'tips',
};
