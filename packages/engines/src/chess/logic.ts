import { forLevel, type Difficulty, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';
import { targetsFor, text } from '../kit/pictures.ts';

const MODES = ['meet', 'pawns', 'mate', 'game'] as const;
type Mode = (typeof MODES)[number];
const FRIENDS = ['careless', 'attentive', 'strong'] as const;
type Friend = (typeof FRIENDS)[number];
const PIECES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'] as const;
type Piece = (typeof PIECES)[number];
/** Mate in one move with few pieces, with many pieces, and mate in two moves. */
const PUZZLE_KINDS = ['easy', 'hard', 'two'] as const;
export type PuzzleKind = (typeof PUZZLE_KINDS)[number];
/** How many there are in `puzzles.ts`, which is too big for this file. */
export const PUZZLE_COUNT: Record<PuzzleKind, number> = { easy: 23, hard: 20, two: 20 };

const zChessConfig = z.object({
  mode: z.enum(MODES).default('meet'),
  /** Letters and numbers at the edge of the board. */
  letters: z.boolean().default(false),
  levels: zLevels(
    {
      /** Null: as many as fit the mode. */
      rounds: z.number().int().min(1).max(12).nullable(),
      friend: z.enum(FRIENDS),
      /** The friend says so before a big piece is lost. */
      warns: z.boolean(),
      /** Columns and rows, for the stars and the pawns. Null: what fits the mode. */
      size: z.number().int().min(5).max(8).nullable(),
      kings: z.boolean(),
      pieces: z.array(z.enum(PIECES)).min(1).max(PIECES.length),
      stars: z.number().int().min(2).max(6),
      rocks: z.number().int().min(0).max(8),
      guards: z.number().int().min(0).max(3),
      puzzles: z.enum(PUZZLE_KINDS),
    },
    {
      1: { rounds: null, friend: 'careless', warns: true, size: null, kings: false, pieces: ['rook', 'bishop'], stars: 4, rocks: 0, guards: 0, puzzles: 'easy' },
      2: { rounds: null, friend: 'attentive', warns: false, size: null, kings: true, pieces: ['queen', 'knight'], stars: 5, rocks: 6, guards: 0, puzzles: 'hard' },
      3: { rounds: null, friend: 'strong', warns: false, size: null, kings: true, pieces: ['knight', 'king', 'pawn', 'bishop', 'rook', 'queen'], stars: 5, rocks: 4, guards: 2, puzzles: 'two' },
    },
  ),
});
export type ChessConfig = z.output<typeof zChessConfig>;

/** One piece collects stars. The board is made from the seed, by `makeField`. */
export interface MeetRound {
  mode: 'meet';
  piece: Piece;
  size: number;
  stars: number;
  rocks: number;
  guards: number;
  seed: number;
}
export interface PawnsRound extends MatchRound {
  mode: 'pawns';
  size: number;
  kings: boolean;
  friend: Friend;
}
export interface GameRound extends MatchRound {
  mode: 'game';
  friend: Friend;
  warns: boolean;
}
export interface MateRound {
  mode: 'mate';
  kind: PuzzleKind;
  /** The number of the puzzle within its kind. */
  puzzle: number;
}
export type ChessRound = MeetRound | PawnsRound | GameRound | MateRound;

const ROUNDS: Record<Mode, Record<Difficulty, number>> = { meet: { 1: 6, 2: 6, 3: 6 }, pawns: { 1: 3, 2: 2, 3: 2 }, mate: { 1: 6, 2: 6, 3: 4 }, game: { 1: 1, 2: 1, 3: 1 } };
const SIZES: Record<'meet' | 'pawns', Record<Difficulty, number>> = { meet: { 1: 5, 2: 6, 3: 8 }, pawns: { 1: 5, 2: 8, 3: 8 } };
const roundsOf = ({ mode, levels }: ChessConfig, level: Difficulty) => forLevel(levels, level).rounds ?? ROUNDS[mode][level];
const sizeOf = ({ mode, levels }: ChessConfig, level: Difficulty) => forLevel(levels, level).size ?? SIZES[mode === 'pawns' ? 'pawns' : 'meet'][level];

const INSTRUCTIONS = {
  meet: text('Collect all the stars!', 'Ramasse toutes les étoiles !', 'لِنَجْمَعْ كُلَّ النُّجُوم!'),
  guards: text('Collect all the stars, and watch out for the guards!', 'Ramasse toutes les étoiles, et attention aux gardiens !', 'لِنَجْمَعْ كُلَّ النُّجُومِ وَنَحْذَرِ الْحُرَّاس!'),
  pawns: text('Bring a pawn to the other side first!', 'Amène un pion de l’autre côté en premier !', 'لِنُوصِلْ جُنْدِيًّا إِلَى الْجِهَةِ الْأُخْرَى أَوَّلًا!'),
  mate: text('Catch the king in one move!', 'Attrape le roi en un seul coup !', 'لِنُمْسِكْ بِالْمَلِكِ بِحَرَكَةٍ وَاحِدَة!'),
  two: text('Catch the king in two moves!', 'Attrape le roi en deux coups !', 'لِنُمْسِكْ بِالْمَلِكِ بِحَرَكَتَيْن!'),
  game: text('Let’s play chess! Catch the king!', 'Jouons aux échecs ! Attrape le roi !', 'لِنَلْعَبِ الشِّطْرَنْج! هَيَّا نُمْسِكُ بِالْمَلِك!'),
} satisfies Record<string, LocalizedText>;

const isMatch = ({ mode }: ChessConfig) => mode === 'pawns' || mode === 'game';

export const chess: EngineLogic<ChessConfig, ChessRound> = {
  id: 'chess',
  version: '1.0.0',
  name: text('Chess', 'Les échecs', 'الشِّطْرَنْج'),
  description: text(
    'Chess step by step: how each piece moves, a battle of pawns, mate in one or two moves, and the whole game against the friend on the screen or between two children.',
    'Les échecs pas à pas : le déplacement de chaque pièce, une bataille de pions, le mat en un ou deux coups, et la partie complète contre l’ami à l’écran ou entre deux enfants.',
    'الشطرنج خطوة بخطوة: كيف تتحرك كل قطعة، ومعركة الجنود، وكش مات بحركة أو حركتين، ثم اللعبة كاملة ضد الصديق على الشاشة أو بين طفلين.',
  ),
  schema: zChessConfig,

  createConfig: ({ catalog, preset }) => zChessConfig.parse(startingConfig('chess', catalog, preset)),
  instructions({ mode, levels }, difficulty) {
    const { guards, puzzles } = forLevel(levels, difficulty);
    if (mode === 'meet') return guards > 0 ? INSTRUCTIONS.guards : INSTRUCTIONS.meet;
    return mode === 'mate' && puzzles === 'two' ? INSTRUCTIONS.two : INSTRUCTIONS[mode];
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'meet', label: text('Get to know the pieces', 'Découvrir les pièces', 'التعرف على القطع') },
        { value: 'pawns', label: text('Battle of pawns', 'Bataille de pions', 'معركة الجنود') },
        { value: 'mate', label: text('Checkmate puzzles', 'Problèmes de mat', 'ألغاز كش مات') },
        { value: 'game', label: text('The whole game', 'La partie complète', 'اللعبة الكاملة') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'pieces', type: 'multi', level: true,
      label: text('Pieces', 'Pièces', 'القطع'),
      options: [
        { value: 'pawn', label: text('Pawn', 'Pion', 'الجندي') },
        { value: 'knight', label: text('Knight', 'Cavalier', 'الحصان') },
        { value: 'bishop', label: text('Bishop', 'Fou', 'الفيل') },
        { value: 'rook', label: text('Rook', 'Tour', 'القلعة') },
        { value: 'queen', label: text('Queen', 'Dame', 'الوزير') },
        { value: 'king', label: text('King', 'Roi', 'الملك') },
      ],
      visible: ({ mode }) => mode === 'meet',
      get: (config, level) => config.levels[level].pieces,
      set: (config, pieces, level) => setLevel(config, level, { pieces: pieces.length > 0 ? (pieces as Piece[]) : config.levels[level].pieces }),
    },
    {
      id: 'stars', type: 'number', level: true, min: 2, max: 6,
      label: text('Stars at the end', 'Étoiles à la fin', 'عدد النجوم في النهاية'),
      visible: ({ mode }) => mode === 'meet',
      get: (config, level) => config.levels[level].stars,
      set: (config, stars, level) => setLevel(config, level, { stars }),
    },
    {
      id: 'rocks', type: 'number', level: true, min: 0, max: 8,
      label: text('Rocks in the way', 'Rochers sur le chemin', 'الصخور في الطريق'),
      visible: ({ mode }) => mode === 'meet',
      get: (config, level) => config.levels[level].rocks,
      set: (config, rocks, level) => setLevel(config, level, { rocks }),
    },
    {
      id: 'guards', type: 'number', level: true, min: 0, max: 3,
      label: text('Guards', 'Gardiens', 'الحراس'),
      help: text('Pieces of the other side. Nobody may stop where a guard could take them.', 'Des pièces de l’autre camp. On ne s’arrête pas là où un gardien peut prendre.', 'قطع من الجهة الأخرى. لا يجوز التوقف حيث يستطيع حارس أن يأخذ القطعة.'),
      visible: ({ mode }) => mode === 'meet',
      get: (config, level) => config.levels[level].guards,
      set: (config, guards, level) => setLevel(config, level, { guards }),
    },
    {
      id: 'puzzles', type: 'choice', level: true,
      label: text('Puzzles', 'Problèmes', 'الألغاز'),
      options: [
        { value: 'easy', label: text('Mate in one move, few pieces', 'Mat en un coup, peu de pièces', 'كش مات بحركة، قطع قليلة') },
        { value: 'hard', label: text('Mate in one move, many pieces', 'Mat en un coup, beaucoup de pièces', 'كش مات بحركة، قطع كثيرة') },
        { value: 'two', label: text('Mate in two moves', 'Mat en deux coups', 'كش مات بحركتين') },
      ],
      visible: ({ mode }) => mode === 'mate',
      get: (config, level) => config.levels[level].puzzles,
      set: (config, puzzles, level) => setLevel(config, level, { puzzles: puzzles as PuzzleKind }),
    },
    {
      id: 'friend', type: 'choice', level: true,
      label: text('How the friend plays', 'Niveau de l’ami', 'مستوى الصديق'),
      options: [
        { value: 'careless', label: text('Carelessly', 'Distrait', 'شارد الذهن') },
        { value: 'attentive', label: text('Misses something now and then', 'Se trompe parfois', 'يخطئ أحيانًا') },
        { value: 'strong', label: text('As well as it can', 'Joue de son mieux', 'يلعب بأفضل ما يستطيع') },
      ],
      visible: isMatch,
      get: (config, level) => config.levels[level].friend,
      set: (config, friend, level) => setLevel(config, level, { friend: friend as Friend }),
    },
    {
      id: 'warns', type: 'toggle', level: true,
      label: text('Warn before a big piece is lost', 'Prévenir avant la perte d’une grande pièce', 'التنبيه قبل خسارة قطعة كبيرة'),
      visible: ({ mode }) => mode === 'game',
      get: (config, level) => config.levels[level].warns,
      set: (config, warns, level) => setLevel(config, level, { warns }),
    },
    {
      id: 'kings', type: 'toggle', level: true,
      label: text('With kings', 'Avec les rois', 'مع الملكين'),
      visible: ({ mode }) => mode === 'pawns',
      get: (config, level) => config.levels[level].kings,
      set: (config, kings, level) => setLevel(config, level, { kings }),
    },
    {
      id: 'size', type: 'number', level: true, min: 5, max: 8,
      label: text('Squares on each side', 'Cases par côté', 'عدد المربعات في كل جهة'),
      visible: ({ mode }) => mode === 'pawns' || mode === 'meet',
      get: sizeOf,
      set: (config, size, level) => setLevel(config, level, { size }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 12,
      label: text('Puzzles or matches', 'Problèmes ou parties', 'عدد الألغاز أو المباريات'),
      get: roundsOf,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'letters', type: 'toggle',
      label: text('Letters and numbers at the edge', 'Lettres et chiffres au bord', 'أحرف وأرقام على الحافة'),
      get: ({ letters }) => letters,
      set: (config, letters) => ({ ...config, letters }),
    },
  ],
  validate: () => [],

  plan: (config, { rng, difficulty, rules }) => {
    const { mode } = config;
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? roundsOf(config, difficulty);
    const size = sizeOf(config, difficulty);
    const { friend, warns, kings, pieces } = level;
    if (mode === 'pawns') return planMatches(rng, count, difficulty).map((round) => ({ ...round, mode, size, kings, friend }));
    if (mode === 'game') return planMatches(rng, count, difficulty).map((round) => ({ ...round, mode, friend, warns }));
    if (mode === 'mate') {
      const kind = level.puzzles;
      const all = Array.from({ length: PUZZLE_COUNT[kind] }, (_, i) => i);
      // The easier ones have the smaller numbers.
      return targetsFor(rng, all, count).sort((a, b) => a - b).map((puzzle) => ({ mode, kind, puzzle }));
    }
    // From round to round there are more stars, rocks and guards, until there are as many as the level says.
    return Array.from({ length: count }, (_, i) => {
      const share = (i + 1) / count;
      return {
        mode,
        piece: pieces[i % pieces.length]!,
        size,
        stars: Math.max(2, Math.ceil(level.stars * (0.45 + 0.55 * share))),
        rocks: Math.round(level.rocks * (0.5 + 0.5 * share)),
        guards: Math.ceil(level.guards * share),
        seed: rng.int(1, 0x7fffffff),
      };
    });
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: (config) => (isMatch(config) ? 'tips' : 'answer'),
  printable: (config) => !isMatch(config),
};
