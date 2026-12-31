import { forLevel, type Difficulty, type EngineLogic, type LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { planMatches, type MatchRound } from '../kit/match/rounds.ts';
import { targetsFor, text } from '../kit/pictures.ts';

const MODES = ['game', 'puzzle'] as const;
type Mode = (typeof MODES)[number];
const FORMS = ['simple', 'flying'] as const;
type Form = (typeof FORMS)[number];
const FRIENDS = ['careless', 'attentive', 'strong'] as const;
type Friend = (typeof FRIENDS)[number];
const SIZES = ['6', '8'] as const;
/** Take three with few pieces around, take more between many pieces, and give one away first. */
const PUZZLE_KINDS = ['easy', 'many', 'first'] as const;
export type PuzzleKind = (typeof PUZZLE_KINDS)[number];
/** How many there are in `puzzles.ts`, which is too big for this file. */
export const PUZZLE_COUNT: Record<PuzzleKind, number> = { easy: 20, many: 20, first: 20 };

const zDraughtsConfig = z.object({
  mode: z.enum(MODES).default('game'),
  /** `simple`: men take ahead, a king moves one square. `flying`: men take backwards as well, kings fly, and the most must be taken. */
  rules: z.enum(FORMS).default('simple'),
  levels: zLevels(
    {
      /** Null: as many as fit the mode. */
      rounds: z.number().int().min(1).max(12).nullable(),
      friend: z.enum(FRIENDS),
      /** Squares on each side. */
      size: z.enum(SIZES),
      /** Whoever can take has to. */
      mustTake: z.boolean(),
      puzzles: z.enum(PUZZLE_KINDS),
    },
    {
      1: { rounds: null, friend: 'careless', size: '6', mustTake: false, puzzles: 'easy' },
      2: { rounds: null, friend: 'attentive', size: '8', mustTake: true, puzzles: 'many' },
      3: { rounds: null, friend: 'strong', size: '8', mustTake: true, puzzles: 'first' },
    },
  ),
});
export type DraughtsConfig = z.output<typeof zDraughtsConfig>;

export interface GameRound extends MatchRound {
  mode: 'game';
  form: Form;
  size: 6 | 8;
  mustTake: boolean;
  friend: Friend;
}
export interface PuzzleRound {
  mode: 'puzzle';
  kind: PuzzleKind;
  /** The number of the puzzle within its kind. */
  puzzle: number;
}
export type DraughtsRound = GameRound | PuzzleRound;

const ROUNDS: Record<Mode, Record<Difficulty, number>> = { game: { 1: 2, 2: 1, 3: 1 }, puzzle: { 1: 6, 2: 6, 3: 5 } };
const roundsOf = ({ mode, levels }: DraughtsConfig, level: Difficulty) => forLevel(levels, level).rounds ?? ROUNDS[mode][level];

const INSTRUCTIONS = {
  simple: text('Hop over the other pieces and take them!', 'Saute par-dessus les autres pions et prends-les !', 'لِنَقْفِزْ فَوْقَ الْأَحْجَارِ الْأُخْرَى وَنَأْخُذْهَا!'),
  flying: text('Now the kings can fly! Take as many pieces as you can!', 'Maintenant, les dames volent ! Prends le plus de pions possible !', 'الْمُلُوكُ تَطِيرُ الْآن! لِنَأْخُذْ أَكْبَرَ عَدَدٍ مِنَ الْأَحْجَار!'),
  puzzle: text('Take all the pieces in one go!', 'Prends tous les pions en un seul coup !', 'لِنَأْخُذْ كُلَّ الْأَحْجَارِ بِحَرَكَةٍ وَاحِدَة!'),
  first: text('Give one piece away first, then take all the others in one go!', 'Donne d’abord un pion, puis prends tous les autres en un seul coup !', 'لِنُعْطِ حَجَرًا أَوَّلًا، ثُمَّ نَأْخُذُ كُلَّ الْأَحْجَارِ بِحَرَكَةٍ وَاحِدَة!'),
} satisfies Record<string, LocalizedText>;

const isGame = ({ mode }: DraughtsConfig) => mode === 'game';

export const draughts: EngineLogic<DraughtsConfig, DraughtsRound> = {
  id: 'draughts',
  version: '1.0.0',
  name: text('Draughts', 'Le jeu de dames', 'الدَّامَة'),
  description: text(
    'Draughts against the friend on the screen or between two children, first on a small board, then on the big one. And puzzles: take all the pieces in one go.',
    'Le jeu de dames contre l’ami à l’écran ou entre deux enfants, d’abord sur un petit damier, puis sur un grand. Et des problèmes : prendre tous les pions en un seul coup.',
    'لعبة الدامة ضد الصديق على الشاشة أو بين طفلين، على لوحة صغيرة أولًا ثم على اللوحة الكبيرة. ومعها ألغاز: أخذ كل الأحجار بحركة واحدة.',
  ),
  schema: zDraughtsConfig,

  createConfig: ({ catalog, preset }) => zDraughtsConfig.parse(startingConfig('draughts', catalog, preset)),
  instructions({ mode, rules, levels }, difficulty) {
    if (mode === 'game') return INSTRUCTIONS[rules];
    return forLevel(levels, difficulty).puzzles === 'first' ? INSTRUCTIONS.first : INSTRUCTIONS.puzzle;
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'game', label: text('A match', 'Une partie', 'مباراة') },
        { value: 'puzzle', label: text('Puzzles', 'Problèmes', 'ألغاز') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'rules', type: 'choice',
      label: text('Rules', 'Règles', 'القواعد'),
      help: text(
        'Simple: men take forwards only, and a king moves one square. International: men take backwards as well, kings fly, and the way that takes most must be played.',
        'Simples : les pions prennent seulement vers l’avant et la dame avance d’une case. Internationales : les pions prennent aussi vers l’arrière, les dames volent et la prise la plus grande est obligatoire.',
        'بسيطة: الأحجار تأخذ إلى الأمام فقط والملك يتحرك مربعًا واحدًا. دولية: الأحجار تأخذ إلى الخلف أيضًا والملوك تطير، ويجب أخذ أكبر عدد ممكن.',
      ),
      options: [
        { value: 'simple', label: text('Simple', 'Simples', 'بسيطة') },
        { value: 'flying', label: text('International, with flying kings', 'Internationales, avec dames volantes', 'دولية، مع ملوك تطير') },
      ],
      visible: isGame,
      get: ({ rules }) => rules,
      set: (config, rules) => ({ ...config, rules: rules as Form }),
    },
    {
      id: 'mustTake', type: 'toggle', level: true,
      label: text('Taking is a must', 'La prise est obligatoire', 'الأخذ إلزامي'),
      help: text('Whoever can take a piece has to. The board shows which pieces can.', 'Qui peut prendre doit prendre. Le damier montre quels pions le peuvent.', 'من يستطيع أن يأخذ يجب أن يأخذ. وتبيّن اللوحة أي الأحجار تستطيع ذلك.'),
      visible: isGame,
      get: (config, level) => config.levels[level].mustTake,
      set: (config, mustTake, level) => setLevel(config, level, { mustTake }),
    },
    {
      id: 'friend', type: 'choice', level: true,
      label: text('How the friend plays', 'Niveau de l’ami', 'مستوى الصديق'),
      options: [
        { value: 'careless', label: text('Carelessly', 'Distrait', 'شارد الذهن') },
        { value: 'attentive', label: text('Misses something now and then', 'Se trompe parfois', 'يخطئ أحيانًا') },
        { value: 'strong', label: text('As well as it can', 'Joue de son mieux', 'يلعب بأفضل ما يستطيع') },
      ],
      visible: isGame,
      get: (config, level) => config.levels[level].friend,
      set: (config, friend, level) => setLevel(config, level, { friend: friend as Friend }),
    },
    {
      id: 'size', type: 'choice', level: true,
      label: text('Board', 'Damier', 'اللوحة'),
      options: [
        { value: '6', label: text('Small, 6 by 6 squares', 'Petit, 6 cases sur 6', 'صغيرة، ٦ في ٦ مربعات') },
        { value: '8', label: text('Big, 8 by 8 squares', 'Grand, 8 cases sur 8', 'كبيرة، ٨ في ٨ مربعات') },
      ],
      visible: isGame,
      get: (config, level) => config.levels[level].size,
      set: (config, size, level) => setLevel(config, level, { size: size as (typeof SIZES)[number] }),
    },
    {
      id: 'puzzles', type: 'choice', level: true,
      label: text('Puzzles', 'Problèmes', 'الألغاز'),
      options: [
        { value: 'easy', label: text('Take three, few pieces', 'Prendre trois pions, peu de pièces', 'أخذ ثلاثة أحجار، قطع قليلة') },
        { value: 'many', label: text('Take four or more, many pieces', 'Prendre quatre pions ou plus, beaucoup de pièces', 'أخذ أربعة أحجار أو أكثر، قطع كثيرة') },
        { value: 'first', label: text('Give one piece away first', 'Donner d’abord un pion', 'إعطاء حجر أولًا') },
      ],
      visible: (config) => !isGame(config),
      get: (config, level) => config.levels[level].puzzles,
      set: (config, puzzles, level) => setLevel(config, level, { puzzles: puzzles as PuzzleKind }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 12,
      label: text('Matches or puzzles', 'Parties ou problèmes', 'عدد المباريات أو الألغاز'),
      get: roundsOf,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: () => [],

  plan: (config, { rng, difficulty, rules }) => {
    const { mode, rules: form } = config;
    const { friend, size, mustTake, puzzles: kind } = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? roundsOf(config, difficulty);
    if (mode === 'game') return planMatches(rng, count, difficulty).map((round) => ({ ...round, mode, form, size: size === '6' ? 6 : 8, mustTake, friend }));
    const all = Array.from({ length: PUZZLE_COUNT[kind] }, (_, i) => i);
    // The easier ones have the smaller numbers.
    return targetsFor(rng, all, count).sort((a, b) => a - b).map((puzzle) => ({ mode, kind, puzzle }));
  },
  suggest: () => ({ ideas: [], missing: [] }),
  help: (config) => (isGame(config) ? 'tips' : 'answer'),
  printable: (config) => !isGame(config),
};
