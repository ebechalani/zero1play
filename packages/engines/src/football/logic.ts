import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import type { GOALS, KeeperWay } from './pitch.ts';

const zGoal = z.enum(['big', 'medium', 'small']);
const zWay = z.enum(['watches', 'walks', 'reacts']);
const zFootballConfig = z.object({
  /** Who guards the goal: a character of the game, or a second child. */
  keeper: z.enum(['friend', 'child']).default('friend'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(20),
      goal: zGoal,
      /** What the friend does in front of his goal. */
      way: zWay,
      /** Cones and players at the end of the game; it begins with fewer. */
      toys: z.number().int().min(0).max(6),
      /** Every other round needs a board. */
      boards: z.boolean(),
      /** How much of the way of the ball the dotted line shows while a child aims. */
      line: z.number().int().min(0).max(12),
    },
    {
      1: { rounds: 5, goal: 'big', way: 'watches', toys: 0, boards: false, line: 8 },
      2: { rounds: 5, goal: 'medium', way: 'walks', toys: 3, boards: false, line: 4 },
      3: { rounds: 5, goal: 'small', way: 'reacts', toys: 4, boards: true, line: 6 },
    },
  ),
});
export type FootballConfig = z.output<typeof zFootballConfig>;

/** One shot. Where everything stands is found out on the stage, because it depends on the shape of the screen: see `arrange.ts`. */
export interface FootballRound {
  seed: number;
  /** From 0 in the first round to 1 in the last one. */
  hard: number;
  goal: keyof typeof GOALS;
  keeper: KeeperWay;
  toys: number;
  /** Players block the straight way: this goal only works off a board. */
  board: boolean;
}

export const football: EngineLogic<FootballConfig, FootballRound> = {
  id: 'football',
  version: '1.0.0',
  name: text('Football', 'Le football', 'كُرَةُ الْقَدَم'),
  description: text(
    'Children aim, choose how hard to kick, and shoot at a goal: past a keeper, around cones and off the boards. Alone, or with a second child in goal.',
    'Les enfants visent, dosent leur force et tirent au but : loin du gardien, entre les cônes, avec l’aide des bandes. Seuls, ou avec un deuxième enfant dans le but.',
    'يصوّب الأطفال ويختارون قوة الركلة ويسددون نحو المرمى: بعيدًا عن الحارس، وبين الأقماع، وبمساعدة الحواجز. وحدهم، أو مع طفل ثانٍ يحرس المرمى.',
  ),
  schema: zFootballConfig,

  createConfig: ({ catalog, preset }) => zFootballConfig.parse(startingConfig('football', catalog, preset)),
  instructions: ({ keeper, levels }, difficulty, round) => {
    if (keeper === 'child') return text('One shoots, one guards the goal!', 'L’un tire, l’autre garde le but !', 'وَاحِدٌ يُسَدِّدُ وَوَاحِدٌ يَحْرُسُ الْمَرْمَى!');
    // Only some rounds have a wall of players.
    if (round ? round.board : forLevel(levels, difficulty).boards) return text('Is the way blocked? Bounce the ball off the side!', 'Le chemin est bloqué ? Fais rebondir le ballon sur le bord !', 'هَلِ الطَّرِيقُ مَسْدُود؟ لِنَجْعَلِ الْكُرَةَ تَرْتَدُّ عَنِ الْحَافَّة!');
    return text('Pull the ball back and let go!', 'Tire le ballon en arrière et lâche-le !', 'نَسْحَبُ الْكُرَةَ إِلَى الْخَلْفِ ثُمَّ نَتْرُكُهَا!');
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'keeper', type: 'choice',
      label: text('In goal', 'Dans le but', 'في المرمى'),
      options: [
        { value: 'friend', label: text('A friend from the game', 'Un ami du jeu', 'صديق من اللعبة') },
        { value: 'child', label: text('A second child', 'Un deuxième enfant', 'طفل ثانٍ') },
      ],
      get: (config) => config.keeper,
      set: (config, keeper) => ({ ...config, keeper: keeper as FootballConfig['keeper'] }),
    },
    {
      id: 'goal', type: 'choice', level: true,
      label: text('Size of the goal', 'Taille du but', 'حجم المرمى'),
      options: [
        { value: 'big', label: text('Big', 'Grand', 'كبير') },
        { value: 'medium', label: text('Medium', 'Moyen', 'متوسط') },
        { value: 'small', label: text('Small', 'Petit', 'صغير') },
      ],
      get: (config, level) => config.levels[level].goal,
      set: (config, goal, level) => setLevel(config, level, { goal: goal as z.output<typeof zGoal> }),
    },
    {
      id: 'way', type: 'choice', level: true,
      label: text('The keeper', 'Le gardien', 'الحارس'),
      visible: ({ keeper }) => keeper === 'friend',
      options: [
        { value: 'watches', label: text('Watches and claps', 'Regarde et applaudit', 'يشاهد ويصفق') },
        { value: 'walks', label: text('Walks to and fro', 'Va et vient', 'يمشي ذهابًا وإيابًا') },
        { value: 'reacts', label: text('Runs towards the ball', 'Court vers le ballon', 'يركض نحو الكرة') },
      ],
      get: (config, level) => config.levels[level].way,
      set: (config, way, level) => setLevel(config, level, { way: way as z.output<typeof zWay> }),
    },
    {
      id: 'toys', type: 'number', level: true, min: 0, max: 6,
      label: text('Cones and players in the way', 'Cônes et joueurs sur le chemin', 'أقماع ولاعبون في الطريق'),
      get: (config, level) => config.levels[level].toys,
      set: (config, toys, level) => setLevel(config, level, { toys }),
    },
    {
      id: 'boards', type: 'toggle', level: true,
      label: text('Some goals only work off the boards', 'Certains buts passent par les bandes', 'أهداف لا تتحقق إلا بارتداد الكرة عن الحواجز'),
      get: (config, level) => config.levels[level].boards,
      set: (config, boards, level) => setLevel(config, level, { boards }),
    },
    {
      id: 'line', type: 'number', level: true, min: 0, max: 12, advanced: true,
      label: text('Length of the dotted line while aiming', 'Longueur des pointillés pendant la visée', 'طول الخط المنقط أثناء التصويب'),
      get: (config, level) => config.levels[level].line,
      set: (config, line, level) => setLevel(config, level, { line }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Shots', 'Tirs', 'عدد الركلات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: () => [],
  plan: (config, { rng, rules, difficulty }) => {
    const { rounds, goal, way, toys, boards } = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? rounds;
    return Array.from({ length: count }, (_, i) => {
      const hard = count > 1 ? i / (count - 1) : 0;
      return {
        seed: rng.int(1, 1e9), hard, goal,
        keeper: config.keeper === 'child' ? 'child' : way,
        toys: Math.min(toys, Math.round(1 + hard * (toys - 1))),
        // Every other round. A single shot has to be one, or the setting would do nothing.
        board: boards && (count === 1 || i % 2 === 1),
      };
    });
  },

  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
  help: () => 'tips',
};
