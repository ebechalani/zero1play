import { forLevel, PICTURE_KINDS, type ConfigIssue, type Difficulty, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text, tooFew } from '../kit/pictures.ts';
import { inventPuzzle, roomFor, type Yard } from './world.ts';

const zCraneConfig = z.object({
  /** What the crane carries. */
  items: zIds(60),
  levels: zLevels(
    {
      cols: z.number().int().min(3).max(6),
      rows: z.number().int().min(2).max(4),
      /** The later rounds of a level have this many, the first ones one less. */
      things: z.number().int().min(1).max(8),
      posts: z.number().int().min(0).max(6),
      /** Lines on the plan make places easy to count. The yard always has them. */
      lines: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { cols: 3, rows: 2, things: 2, posts: 0, lines: true, rounds: 4 },
      2: { cols: 4, rows: 3, things: 4, posts: 0, lines: true, rounds: 4 },
      3: { cols: 5, rows: 4, things: 6, posts: 4, lines: false, rounds: 4 },
    },
  ),
});
export type CraneConfig = z.output<typeof zCraneConfig>;

export interface CraneThing {
  id: string;
  start: number;
  goal: number;
  /** The least number of moves, around the posts. */
  least: number;
}

export interface CraneRound extends Yard {
  things: CraneThing[];
  lines: boolean;
}

/** What the teacher wishes for does not fit. The game goes on with less, and says so here. */
const TOO_MANY = {
  things: (level: Difficulty, wanted: number, room: number) =>
    text(
      `Level ${level}: the grid has room for ${room} moving things at most, not ${wanted}. Choose a larger grid or fewer posts.`,
      `Niveau ${level} : la grille peut contenir au plus ${room} objets à déplacer, et non ${wanted}. Choisissez une grille plus grande ou moins de poteaux.`,
      `المستوى ${level}: أكبر عدد من الأشياء تتسع له الشبكة هو ${room} وليس ${wanted}. اختر شبكة أكبر أو أعمدة أقل.`,
    ),
  posts: (level: Difficulty, wanted: number, room: number) =>
    text(
      `Level ${level}: the grid has room for ${room} posts at most, not ${wanted}. Choose a larger grid.`,
      `Niveau ${level} : la grille peut contenir au plus ${room} poteaux, et non ${wanted}. Choisissez une grille plus grande.`,
      `المستوى ${level}: أكبر عدد من الأعمدة تتسع له الشبكة هو ${room} وليس ${wanted}. اختر شبكة أكبر.`,
    ),
  pictures: (level: Difficulty, wanted: number, have: number) =>
    text(
      `Level ${level} moves ${wanted} different things, but there are only ${have} pictures. Add more pictures.`,
      `Le niveau ${level} fait déplacer ${wanted} objets différents, mais il n’y a que ${have} images. Ajoutez des images.`,
      `في المستوى ${level} عدد الأشياء المختلفة ${wanted}، لكن عدد الصور ${have} فقط. أضف صورًا أخرى.`,
    ),
};

export const crane: EngineLogic<CraneConfig, CraneRound> = {
  id: 'crane',
  version: '1.0.0',
  name: text('The crane', 'La grue', 'الرَّافِعَة'),
  description: text(
    'Children steer a crane and move things until everything stands as on the plan.',
    'Les enfants pilotent une grue et déplacent des objets jusqu’à ce que tout soit comme sur le plan.',
    'يقود الأطفال رافعة وينقلون الأشياء حتى يصبح كل شيء كما في المخطط.',
  ),
  schema: zCraneConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zCraneConfig.parse({ ...startingConfig('crane', catalog, preset), items: resources.filter(isPicture).slice(0, 60).map(({ id }) => id) }),
  instructions: () => text('With the crane, make everything look like the plan.', 'Avec la grue, range tout comme sur le plan.', 'نُحَرِّكُ الرَّافِعَةَ لِيُصْبِحَ كُلُّ شَيْءٍ كَمَا فِي الْمُخَطَّط.'),
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Things for the crane', 'Objets pour la grue', 'أشياء للرافعة'),
      help: text(
        'Any pictures. Choose some that are easy to tell apart, at least six for the hardest level.',
        'N’importe quelles images. Choisissez-en qui se distinguent bien, au moins six pour le niveau difficile.',
        'أي صور تريد. اختر صورًا يسهل التمييز بينها، ستًّا على الأقل للمستوى الصعب.',
      ),
      kinds: [...PICTURE_KINDS],
      min: 2,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'things', type: 'number', level: true, min: 1, max: 8,
      label: text('Things to move', 'Objets à déplacer', 'عدد الأشياء'),
      help: text('The first rounds have one less. A small grid holds fewer things.', 'Les premières manches en ont un de moins. Une petite grille contient moins d’objets.', 'في الجولات الأولى شيء أقل. الشبكة الصغيرة تتسع لأشياء أقل.'),
      get: (config, level) => config.levels[level].things,
      set: (config, things, level) => setLevel(config, level, { things }),
    },
    {
      id: 'cols', type: 'number', level: true, min: 3, max: 6,
      label: text('Places side by side', 'Places côte à côte', 'عدد الأماكن في الصف'),
      get: (config, level) => config.levels[level].cols,
      set: (config, cols, level) => setLevel(config, level, { cols }),
    },
    {
      id: 'rows', type: 'number', level: true, min: 2, max: 4,
      label: text('Rows', 'Rangées', 'عدد الصفوف'),
      get: (config, level) => config.levels[level].rows,
      set: (config, rows, level) => setLevel(config, level, { rows }),
    },
    {
      id: 'posts', type: 'number', level: true, min: 0, max: 6,
      label: text('Posts in the way', 'Poteaux sur le chemin', 'أعمدة في الطريق'),
      get: (config, level) => config.levels[level].posts,
      set: (config, posts, level) => setLevel(config, level, { posts }),
    },
    {
      id: 'lines', type: 'toggle', level: true,
      label: text('Lines on the plan', 'Quadrillage sur le plan', 'خطوط على المخطط'),
      help: text('Without lines, children have to estimate the places.', 'Sans quadrillage, les enfants doivent estimer les places.', 'من دون خطوط، على الأطفال تقدير الأماكن.'),
      get: (config, level) => config.levels[level].lines,
      set: (config, lines, level) => setLevel(config, level, { lines }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config, ctx) => {
    const have = available(config.items, ctx).length;
    const warnings = ([1, 2, 3] as const).flatMap((level): ConfigIssue[] => {
      const { cols, rows, things, posts } = config.levels[level];
      const room = roomFor(cols, rows, posts);
      return [
        ...(things > room.things ? [{ level: 'warning' as const, message: TOO_MANY.things(level, things, room.things) }] : []),
        ...(posts > room.posts ? [{ level: 'warning' as const, message: TOO_MANY.posts(level, posts, room.posts) }] : []),
        ...(have > 1 && Math.min(things, room.things) > have ? [{ level: 'warning' as const, slotId: 'items', message: TOO_MANY.pictures(level, things, have) }] : []),
      ];
    });
    return [...tooFew(config.items, ctx, 2), ...warnings];
  },
  plan: (config, { rng, rules, difficulty, resource }) => {
    const pictures = available(config.items, { resource });
    if (pictures.length < 2) return [];
    const { cols, rows, things, posts, lines, rounds: usual } = forLevel(config.levels, difficulty);
    const rounds = rules.rounds ?? usual;
    const row = rules.shuffle ? rng.shuffle(pictures) : pictures;
    let used = 0;
    return Array.from({ length: rounds }, (_, round): CraneRound => {
      const isEarly = round < Math.floor(rounds / 2);
      const wanted = Math.min(pictures.length, Math.max(1, things - Number(isEarly)));
      const { starts, goals, least, ...yard } = inventPuzzle(rng, { cols, rows, posts, things: wanted });
      // One picture after the other, so that all of them get their turn.
      const crates = starts.map((start, i): CraneThing => ({ id: row[(used + i) % row.length].id, start, goal: goals[i], least: least[i] }));
      used += starts.length;
      return { ...yard, things: crates, lines };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(isPicture);
    if (pictures.length < 2) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'crane:plan', templateId: 'build-like-the-plan', engineId: 'crane',
          title: text('Like on the plan', 'Comme sur le plan', 'كَمَا فِي الْمُخَطَّط'),
          reason: text('A crane can carry any picture.', 'Une grue peut porter n’importe quelle image.', 'تستطيع الرافعة حمل أي صورة.'),
          config: crane.createConfig({ resources: pictures, catalog }) as unknown as Record<string, unknown>,
          score: 0.4,
        },
      ],
      missing: [],
    };
  },
  // What hangs on the crane does not matter for reading a plan, so a theme may change it.
  retheme: (config, objectIds) => (objectIds.length > 1 ? { ...config, items: objectIds.slice(0, 60) } : null),
};
