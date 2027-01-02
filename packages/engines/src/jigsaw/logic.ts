import { forLevel, type EngineLogic, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, targetsFor, text, tooFew } from '../kit/pictures.ts';
import { countOf, GRIDS, gridFor } from './layout.ts';
import type { Grid } from './shapes.ts';
import { mix } from './slide.ts';

/** `picture`: the frame shows it faintly. `lines`: only where the pieces meet. `none`: an empty frame. */
export const GUIDES = ['picture', 'lines', 'none'] as const;
const BOARDS = { '3x2': { cols: 3, rows: 2 }, '3x3': { cols: 3, rows: 3 }, '4x4': { cols: 4, rows: 4 } } as const;
const [FEWEST, MOST] = [countOf(GRIDS[0]), countOf(GRIDS.at(-1)!)];
const zPieces = z.number().int().min(FEWEST).max(MOST);

const zJigsawConfig = z.object({
  items: zIds(60),
  /** Pieces with knobs, or tiles that slide into one empty place. */
  mode: z.enum(['pieces', 'slide']).default('pieces'),
  /** Small numbers on the sliding tiles. */
  numbers: z.boolean().default(true),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(10),
      /** Pieces in the first and in the last round. */
      from: zPieces,
      to: zPieces,
      guide: z.enum(GUIDES),
      board: z.enum(['3x2', '3x3', '4x4']),
      /** So many moves mix the last board. The first ones are easier. */
      moves: z.number().int().min(2).max(60),
    },
    {
      1: { rounds: 4, from: 4, to: 6, guide: 'picture', board: '3x2', moves: 7 },
      2: { rounds: 3, from: 9, to: 12, guide: 'lines', board: '3x3', moves: 14 },
      3: { rounds: 2, from: 15, to: 20, guide: 'none', board: '4x4', moves: 26 },
    },
  ),
});
export type JigsawConfig = z.output<typeof zJigsawConfig>;

interface Common extends Grid {
  pictureId: string;
  /** Decides how the picture is cut and what surrounds a single thing. */
  seed: number;
}
export interface PiecesRound extends Common {
  mode: 'pieces';
  /** Pieces are numbered row by row. In this order they come onto the table. */
  order: number[];
}
export interface SlideRound extends Common {
  mode: 'slide';
  /** See slide.ts. */
  board: number[];
  solution: number[];
}
export type JigsawRound = PiecesRound | SlideRound;

const KINDS = ['background', 'object', 'animal'] as const;
const canBePuzzle = ({ kind, image }: Resource) => image != null && (KINDS as readonly string[]).includes(kind);
const usable = (items: string[], ctx: Pick<PlanContext, 'resource'>) => available(items, ctx).filter(canBePuzzle);

/** From the first value to the last, round by round. */
const along = (round: number, rounds: number) => (rounds > 1 ? round / (rounds - 1) : 1);

const isPieces = ({ mode }: JigsawConfig) => mode === 'pieces';
const isSlide = ({ mode }: JigsawConfig) => mode === 'slide';

export const jigsaw: EngineLogic<JigsawConfig, JigsawRound> = {
  id: 'jigsaw',
  version: '1.0.0',
  name: text('Jigsaw puzzle', 'Puzzle', 'أُحْجِيَةُ الصُّورَة'),
  description: text('Put a picture together, from pieces with knobs or by sliding tiles.', 'Reconstituer une image, avec des pièces à emboîter ou des carreaux à faire glisser.', 'تركيب صورة من قطع متشابكة أو من مربعات تنزلق.'),
  schema: zJigsawConfig,

  createConfig: ({ resources, catalog, preset }) => zJigsawConfig.parse({ ...startingConfig('jigsaw', catalog, preset), items: resources.filter(canBePuzzle).map(({ id }) => id) }),
  instructions: ({ mode }) =>
    mode === 'pieces'
      ? text('Put the picture together.', 'Assemble les pièces du puzzle.', 'نُرَكِّبُ الصُّورَةَ قِطْعَةً قِطْعَة.')
      : text('Slide the tiles until the picture is right.', 'Fais glisser les carreaux pour refaire l’image.', 'نُحَرِّكُ الْمُرَبَّعَاتِ حَتَّى تَكْتَمِلَ الصُّورَة.'),
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('Each picture becomes a puzzle. Landscapes with many details work best.', 'Chaque image devient un puzzle. Les paysages riches en détails conviennent le mieux.', 'تصبح كل صورة أحجية. المناظر الغنية بالتفاصيل هي الأفضل.'),
      kinds: [...KINDS],
      min: 1,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('Kind of puzzle', 'Type de puzzle', 'نوع الأحجية'),
      options: [
        { value: 'pieces', label: text('Pieces with knobs', 'Pièces à emboîter', 'قطع متشابكة') },
        { value: 'slide', label: text('Sliding tiles', 'Carreaux à glisser', 'مربعات تنزلق') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as JigsawConfig['mode'] }),
    },
    {
      id: 'from', type: 'number', level: true, min: FEWEST, max: MOST, visible: isPieces,
      label: text('Pieces in the first round', 'Pièces à la première manche', 'عدد القطع في الجولة الأولى'),
      help: text('The nearest puzzle that is not larger is used. Small screens may show fewer pieces.', 'Le jeu choisit le puzzle le plus proche, sans dépasser ce nombre. Les petits écrans montrent parfois moins de pièces.', 'تُستخدم أقرب أحجية لا تتجاوز هذا العدد. قد تعرض الشاشات الصغيرة قطعًا أقل.'),
      get: (config, level) => config.levels[level].from,
      set: (config, from, level) => setLevel(config, level, { from }),
    },
    {
      id: 'to', type: 'number', level: true, min: FEWEST, max: MOST, visible: isPieces,
      label: text('Pieces in the last round', 'Pièces à la dernière manche', 'عدد القطع في الجولة الأخيرة'),
      get: (config, level) => config.levels[level].to,
      set: (config, to, level) => setLevel(config, level, { to }),
    },
    {
      id: 'guide', type: 'choice', level: true, visible: isPieces,
      label: text('What the frame shows', 'Ce que montre le cadre', 'ما يظهر في الإطار'),
      options: [
        { value: 'picture', label: text('The picture, very faintly', 'L’image, très pâle', 'الصورة باهتة جدًا') },
        { value: 'lines', label: text('The shapes of the pieces', 'Les contours des pièces', 'حدود القطع') },
        { value: 'none', label: text('Nothing', 'Rien', 'لا شيء') },
      ],
      get: (config, level) => config.levels[level].guide,
      set: (config, value, level) => setLevel(config, level, { guide: value as (typeof GUIDES)[number] }),
    },
    {
      id: 'board', type: 'choice', level: true, visible: isSlide,
      label: text('Places on the board', 'Cases du plateau', 'عدد خانات اللوح'),
      options: [
        { value: '3x2', label: text('3 × 2', '3 × 2', '3 × 2') },
        { value: '3x3', label: text('3 × 3', '3 × 3', '3 × 3') },
        { value: '4x4', label: text('4 × 4', '4 × 4', '4 × 4') },
      ],
      get: (config, level) => config.levels[level].board,
      set: (config, value, level) => setLevel(config, level, { board: value as keyof typeof BOARDS }),
    },
    {
      id: 'moves', type: 'number', level: true, min: 2, max: 60, visible: isSlide,
      label: text('Moves that mix the picture', 'Coups pour mélanger l’image', 'عدد الحركات لخلط الصورة'),
      help: text('The first rounds are mixed a little less.', 'Les premières manches sont un peu moins mélangées.', 'تُخلط الجولات الأولى أقل قليلًا.'),
      get: (config, level) => config.levels[level].moves,
      set: (config, moves, level) => setLevel(config, level, { moves }),
    },
    {
      id: 'numbers', type: 'toggle', visible: isSlide,
      label: text('Small numbers on the tiles', 'Petits numéros sur les carreaux', 'أرقام صغيرة على المربعات'),
      get: (config) => config.numbers,
      set: (config, numbers) => ({ ...config, numbers }),
    },
    {
      id: 'rounds', type: 'number', level: true, advanced: true, min: 1, max: 10,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config, ctx) => tooFew(usable(config.items, ctx).map(({ id }) => id), ctx, 1),
  plan: (config, ctx) => {
    const { rng, rules, difficulty } = ctx;
    const level = forLevel(config.levels, difficulty);
    const pictures = targetsFor(rng, usable(config.items, ctx), rules.rounds ?? level.rounds, rules.shuffle);
    const [low, high] = [level.from, level.to].map((pieces) => GRIDS.indexOf(gridFor(pieces)));
    return pictures.map(({ id: pictureId }, round): JigsawRound => {
      const seed = rng.int(1, 1_000_000);
      const share = along(round, pictures.length);
      if (config.mode === 'slide') {
        const grid = BOARDS[level.board];
        const moves = Math.max(2, Math.round(level.moves * (0.55 + 0.45 * share)));
        return { mode: 'slide', pictureId, seed, ...grid, ...mix(rng, grid.cols, grid.rows, moves) };
      }
      const grid = GRIDS[Math.round(low + (high - low) * share)];
      return { mode: 'pieces', pictureId, seed, ...grid, order: rng.shuffle(Array.from({ length: countOf(grid) }, (_, piece) => piece)) };
    });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = resources.filter(canBePuzzle);
    if (pictures.length === 0) return { ideas: [], missing: [] };
    const base = (preset: Partial<JigsawConfig>) => jigsaw.createConfig({ resources: pictures, catalog, preset }) as unknown as Record<string, unknown>;
    // A landscape becomes a much better puzzle than a single thing.
    const share = pictures.filter(({ kind }) => kind === 'background').length / pictures.length;
    return {
      ideas: [
        {
          id: 'jigsaw:pieces', templateId: 'jigsaw-picture', engineId: 'jigsaw',
          title: text('Put the picture together', 'Reconstitue l’image', 'لِنُرَكِّبِ الصُّورَة'),
          reason: text('Any picture can become a puzzle.', 'Toute image peut devenir un puzzle.', 'يمكن أن تصبح أي صورة أحجية.'),
          config: base({ mode: 'pieces' }),
          score: 0.45 + 0.4 * share,
        },
        {
          id: 'jigsaw:slide', templateId: 'sliding-puzzle', engineId: 'jigsaw',
          title: text('Slide the picture', 'L’image qui glisse', 'الصُّورَةُ الْمُنْزَلِقَة'),
          reason: text('Any picture can be mixed and slid back.', 'Toute image peut être mélangée puis remise en ordre.', 'يمكن خلط أي صورة ثم إعادتها بالتحريك.'),
          config: base({ mode: 'slide' }),
          score: 0.35 + 0.3 * share,
        },
      ],
      missing: [],
    };
  },
  printable: isPieces,
  // Two hints do not help much with twenty pieces, and nobody wants the whole picture put together by somebody else.
  // So a hint helps with one piece, as often as wanted. Lost tiles can be slid home by the friend.
  help: (config) => (isPieces(config) ? 'tips' : 'answer'),
};
