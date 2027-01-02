import { forLevel, zId, type Difficulty, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { isPicture, text } from '../kit/pictures.ts';
import { inventMaze, type Maze } from './maze.ts';

export const MODES = ['see', 'turns', 'dark'] as const;
/** What the walls are made of. */
export const LOOKS = ['hedge', 'reef', 'blocks'] as const;
export type Look = (typeof LOOKS)[number];
/** What waits at the end when nobody chose a picture. */
const GOALS = { hedge: ['home', 'picnic'], reef: ['pearl'], blocks: ['star'] } as const;
export type Goal = (typeof GOALS)[Look][number];

export const zMazeConfig = z.object({
  mode: z.enum(MODES).default('see'),
  walls: z.enum(['mixed', ...LOOKS]).default('mixed'),
  /** Null: `env.friend` walks, the mascot who does not explain the game. */
  walkerId: zId.nullable().default(null),
  goalId: zId.nullable().default(null),
  itemId: zId.nullable().default(null),
  levels: zLevels(
    {
      cols: z.number().int().min(3).max(12),
      rows: z.number().int().min(3).max(8),
      items: z.number().int().min(0).max(4),
      loops: z.number().int().min(0).max(6),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { cols: 5, rows: 4, items: 0, loops: 0, rounds: 4 },
      2: { cols: 8, rows: 6, items: 2, loops: 0, rounds: 4 },
      3: { cols: 12, rows: 8, items: 3, loops: 3, rounds: 4 },
    },
  ),
});
export type MazeConfig = z.output<typeof zMazeConfig>;

export interface MazeRound {
  mode: MazeConfig['mode'];
  look: Look;
  goal: Goal;
  walkerId: string | null;
  goalId: string | null;
  itemId: string | null;
  /** The same task in several sizes, the biggest first. The stage takes the first one whose places are big enough for a finger. */
  mazes: Maze[];
}

/** The first maze of a level has so much of the full width and height. */
const FIRST = 0.75;
/** A smaller version has about so many of the places of the one before. */
const SMALLER = 0.8;
/** What fits on every stage. */
const SMALLEST = 20;

/** From the size that is wanted down to one that every phone can show. */
export function sizesFrom(cols: number, rows: number): [number, number][] {
  const sizes: [number, number][] = [[cols, rows]];
  for (let [x, y] = [cols, rows]; x * y > SMALLEST; ) {
    const goal = x * y * SMALLER;
    while (x * y > goal && x * y > SMALLEST) [x, y] = x / y > cols / rows || y <= 3 ? [x - 1, y] : [x, y - 1];
    sizes.push([x, y]);
  }
  return sizes;
}

const levelNumber = (id: 'cols' | 'rows' | 'items' | 'loops' | 'rounds', label: ReturnType<typeof text>, min: number, max: number, advanced: boolean) => ({
  id, type: 'number' as const, level: true, advanced, label, min, max,
  get: (config: MazeConfig, level: Difficulty) => config.levels[level][id],
  set: (config: MazeConfig, value: number, level: Difficulty) => setLevel(config, level, { [id]: value }),
});
const single = (id: 'walkerId' | 'goalId' | 'itemId') => ({
  min: 0,
  max: 1,
  get: (config: MazeConfig) => (config[id] ? [config[id]] : []),
  set: (config: MazeConfig, ids: string[]) => ({ ...config, [id]: ids[0] ?? null }),
});

const SENTENCES: Record<MazeConfig['mode'], Record<'go' | 'collect', ReturnType<typeof text>>> = {
  see: {
    go: text('Let’s find the way!', 'Trouvons le chemin !', 'لِنَبْحَثْ عَنِ الطَّرِيقِ!'),
    collect: text('Let’s collect everything and find the way!', 'Ramassons tout et trouvons le chemin !', 'لِنَجْمَعْ كُلَّ شَيْءٍ وَنَبْحَثْ عَنِ الطَّرِيقِ!'),
  },
  turns: {
    go: text('Steer all the way to the goal!', 'Conduis jusqu’au but !', 'لِنَقُدْ حَتَّى نَصِلَ إِلَى الْهَدَفِ!'),
    collect: text('Collect everything, then steer to the goal!', 'Ramasse tout, puis conduis jusqu’au but !', 'لِنَجْمَعْ كُلَّ شَيْءٍ، ثُمَّ لِنَقُدْ إِلَى الْهَدَفِ!'),
  },
  dark: {
    go: text('It is night. Let’s find the way!', 'Il fait nuit. Trouvons le chemin !', 'حَلَّ اللَّيْلُ. لِنَبْحَثْ عَنِ الطَّرِيقِ!'),
    collect: text('It is night. Let’s collect everything and find the way!', 'Il fait nuit. Ramassons tout et trouvons le chemin !', 'حَلَّ اللَّيْلُ. لِنَجْمَعْ كُلَّ شَيْءٍ وَنَبْحَثْ عَنِ الطَّرِيقِ!'),
  },
};

export const maze: EngineLogic<MazeConfig, MazeRound> = {
  id: 'maze',
  version: '1.0.0',
  name: text('The maze', 'Le labyrinthe', 'الْمَتَاهَة'),
  description: text('Find the way out of a maze.', 'Trouver le chemin dans un labyrinthe.', 'إيجاد الطريق في المتاهة.'),
  schema: zMazeConfig,

  // Who comes first walks, the second one waits at the end, and the third one lies on the way.
  createConfig: ({ resources, catalog, preset }) => {
    const pictures = resources.filter(isPicture);
    const walker = pictures.find(({ kind }) => kind === 'animal' || kind === 'character');
    const [goal, item] = pictures.filter((picture) => picture !== walker);
    return zMazeConfig.parse({ walkerId: walker?.id ?? null, goalId: goal?.id ?? null, itemId: item?.id ?? null, ...startingConfig('maze', catalog, preset) });
  },
  // The gate stays shut until everything is collected, so that is said before.
  instructions: ({ mode, levels }, difficulty, round) =>
    SENTENCES[mode][(round ? round.mazes[0].items.length : levels[difficulty].items) > 0 ? 'collect' : 'go'],
  resourceIds: ({ walkerId, goalId, itemId }) => [...new Set([walkerId, goalId, itemId].filter((id) => id !== null))],

  slots: [
    { id: 'walker', label: text('Who walks', 'Qui marche', 'من يمشي'), help: text('Empty: Zero or One.', 'Sans image : Zéro ou One.', 'فارغ: زيرو أو ون.'), kinds: ['animal', 'character', 'object'], ...single('walkerId') },
    { id: 'goal', label: text('What waits at the end', 'Ce qui attend à l’arrivée', 'ما ينتظر في النهاية'), help: text('Empty: a house, a picnic, a pearl or a star.', 'Sans image : une maison, un pique-nique, une perle ou une étoile.', 'فارغ: بيت أو نزهة أو لؤلؤة أو نجمة.'), kinds: ['object', 'animal', 'character', 'symbol', 'shape', 'number', 'letter'], ...single('goalId') },
    { id: 'item', label: text('Things to collect', 'Objets à ramasser', 'أشياء للجمع'), help: text('Empty: something that suits the maze.', 'Sans image : un objet assorti au labyrinthe.', 'فارغ: شيء يناسب المتاهة.'), kinds: ['object', 'symbol', 'shape', 'number', 'letter'], ...single('itemId') },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('How children find the way', 'Comment les enfants trouvent le chemin', 'كيف يجد الأطفال الطريق'),
      options: [
        { value: 'see', label: text('Seen from above, with a finger', 'Vu d’en haut, avec le doigt', 'من الأعلى، بالإصبع') },
        { value: 'turns', label: text('Forward, left and right', 'Avancer, gauche et droite', 'إلى الأمام ويسارًا ويمينًا') },
        { value: 'dark', label: text('At night, with a lantern', 'La nuit, avec une lanterne', 'في الليل، مع فانوس') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as MazeConfig['mode'] }),
    },
    {
      id: 'walls',
      type: 'choice',
      label: text('Walls', 'Murs', 'الجدران'),
      options: [
        { value: 'mixed', label: text('Always something else', 'Toujours différents', 'متنوعة') },
        { value: 'hedge', label: text('Hedges', 'Haies', 'أسيجة من الشجر') },
        { value: 'reef', label: text('Corals', 'Coraux', 'مرجان') },
        { value: 'blocks', label: text('Toy blocks', 'Cubes en bois', 'مكعبات') },
      ],
      get: (config) => config.walls,
      set: (config, value) => ({ ...config, walls: value as MazeConfig['walls'] }),
    },
    levelNumber('rounds', text('Rounds', 'Manches', 'الجولات'), 1, 20, false),
    { ...levelNumber('cols', text('Places across', 'Cases en largeur', 'عدد الخانات عرضًا'), 3, 12, false), help: text('The first mazes are a little smaller, and so are those on a small screen.', 'Les premiers labyrinthes sont un peu plus petits, comme ceux d’un petit écran.', 'المتاهات الأولى أصغر قليلًا، وكذلك المتاهات على الشاشات الصغيرة.') },
    levelNumber('rows', text('Places down', 'Cases en hauteur', 'عدد الخانات طولًا'), 3, 8, false),
    levelNumber('items', text('Things to collect', 'Objets à ramasser', 'أشياء للجمع'), 0, 4, false),
    levelNumber('loops', text('Extra openings', 'Passages supplémentaires', 'ممرات إضافية'), 0, 6, true),
  ],

  validate: () => [],
  plan: (config, { rng, rules, difficulty, resource }) => {
    const level = forLevel(config.levels, difficulty);
    const count = rules.rounds ?? level.rounds;
    const known = (id: string | null) => (id && resource(id) ? id : null);
    const looks = config.walls === 'mixed' ? rng.shuffle(LOOKS) : [config.walls];
    const firstGoal = rng.int(0, 1);
    return Array.from({ length: count }, (_, i): MazeRound => {
      // Every maze is a little bigger than the one before.
      const share = FIRST + (1 - FIRST) * (count === 1 ? 1 : i / (count - 1));
      const [cols, rows] = [level.cols, level.rows].map((size) => Math.max(3, Math.round(size * share)));
      const look = looks[i % looks.length];
      const goals = GOALS[look];
      return {
        mode: config.mode,
        look,
        goal: goals[(firstGoal + i) % goals.length],
        walkerId: known(config.walkerId),
        goalId: known(config.goalId),
        itemId: known(config.itemId),
        mazes: sizesFrom(cols, rows).map(([cols, rows]) =>
          inventMaze(rng, { cols, rows, items: level.items, loops: Math.round((level.loops * cols * rows) / (level.cols * level.rows)), branching: 0.1 * (difficulty - 1), isFacing: difficulty === 1 }),
        ),
      };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length === 0) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'maze:see', templateId: 'find-the-way', engineId: 'maze',
          title: text('Find the way', 'Trouve le chemin', 'لِنَبْحَثْ عَنِ الطَّرِيق'),
          reason: text('One picture walks through the maze or waits at its end.', 'Une image traverse le labyrinthe ou attend à l’arrivée.', 'إحدى الصور تعبر المتاهة أو تنتظر في نهايتها.'),
          config: maze.createConfig({ resources: pictures, catalog, preset: { mode: 'see' } }) as unknown as Record<string, unknown>,
          score: 0.3,
        },
      ],
      missing: [],
    };
  },
  // Who walks and where to is only decoration; the way is what is learned.
  retheme: (config, objectIds) => (objectIds.length > 0 ? { ...config, goalId: objectIds[0], itemId: objectIds[1] ?? null } : null),
};
