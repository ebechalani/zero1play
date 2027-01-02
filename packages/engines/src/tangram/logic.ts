import { forLevel, type ConfigIssue, type EngineLogic, type Rng, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { FIGURES, PICTURES, THEMES, type FigureId, type PictureId, type Theme } from './gallery.ts';

const MODES = ['first', 'tangram'] as const;
/** What the board shows of the figure: every place, a few of them, or nothing but the outline. */
const GUIDES = ['pieces', 'some', 'shape'] as const;

const zTangramConfig = z.object({
  mode: z.enum(MODES).default('tangram'),
  /** No theme at all means that everything may come. */
  themes: z
    .array(z.enum(THEMES))
    .max(THEMES.length)
    .default([...THEMES])
    .transform((themes) => THEMES.filter((theme) => themes.includes(theme))),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(12),
      // Of the seven pieces.
      guide: z.enum(GUIDES),
      /** The pieces lie there turned, and have to be turned back. */
      turned: z.boolean(),
      // Of the simple pictures.
      /** At most so many pieces. */
      pieces: z.number().int().min(2).max(6),
      /** Pieces that belong nowhere. */
      strangers: z.number().int().min(0).max(3),
      /** Every place has the colour of its piece. */
      coloured: z.boolean(),
    },
    {
      1: { rounds: 3, guide: 'pieces', turned: false, pieces: 3, strangers: 0, coloured: true },
      2: { rounds: 3, guide: 'some', turned: true, pieces: 5, strangers: 0, coloured: false },
      3: { rounds: 4, guide: 'shape', turned: true, pieces: 6, strangers: 2, coloured: false },
    },
  ),
});
export type TangramConfig = z.output<typeof zTangramConfig>;
type Level = TangramConfig['levels'][1];

/** Plain data only. The drawings stay in files of their own. */
export type TangramRound =
  | {
      mode: 'tangram';
      figure: FigureId;
      /** Numbers of the pieces whose places are drawn on the board. */
      lines: number[];
      /** How many eighths of a circle each piece is turned away from the solution, and whether the slanted one lies on its other side. */
      turns: number[];
      flipped: boolean;
    }
  | { mode: 'first'; figure: PictureId; coloured: boolean; strangers: number; seed: number };

/** Pictures of the chosen themes that are about as hard as wanted, the easy ones first. When there are not enough, the nearest ones help out. */
function choose<Id extends string>(rng: Rng, gallery: Record<Id, { theme: Theme; ease: number }>, { themes }: TangramConfig, [from, to]: [number, number], rounds: number, shuffle: boolean): Id[] {
  const all = (Object.keys(gallery) as Id[]).filter((id) => themes.length === 0 || themes.includes(gallery[id].theme));
  const distance = (id: Id) => Math.max(0, from - gallery[id].ease, gallery[id].ease - to);
  const nearest = (shuffle ? rng.shuffle(all) : all).sort((a, b) => distance(a) - distance(b));
  const chosen = Array.from({ length: rounds }, (_, i) => nearest[i % nearest.length]);
  return shuffle ? chosen.sort((a, b) => gallery[a].ease - gallery[b].ease) : chosen;
}

const BIG_ONES = [0, 1];
const OTHERS = [2, 3, 4, 5, 6];
/** With some help: the places of the big triangles and of a few others. Each round shows one less. */
const linesFor = (guide: Level['guide'], round: number, rng: Rng) =>
  guide === 'pieces' ? [...BIG_ONES, ...OTHERS] : guide === 'shape' ? [] : [...BIG_ONES, ...rng.sample(OTHERS, Math.max(0, 2 - round))].sort();

const isTangram = ({ mode }: TangramConfig) => mode === 'tangram';
const isFirst = ({ mode }: TangramConfig) => mode === 'first';
const change = (key: keyof Level): Pick<Extract<SettingSpec<TangramConfig>, { type: 'toggle' }>, 'get' | 'set'> => ({
  get: (config, level) => config.levels[level][key] as boolean,
  set: (config, value, level) => setLevel(config, level, { [key]: value }),
});

export const tangram: EngineLogic<TangramConfig, TangramRound> = {
  id: 'tangram',
  version: '1.0.0',
  name: text('Tangram', 'Le tangram', 'التَّانْغْرَام'),
  description: text(
    'Children lay pictures from circles, bars and triangles, or from the seven pieces of the tangram. Every arrangement that fills the figure is right.',
    'Les enfants composent des images avec des ronds, des barres et des triangles, ou avec les sept pièces du tangram. Tout assemblage qui remplit la figure est juste.',
    'يركّب الأطفال صورًا من دوائر وعصيّ ومثلثات، أو من قطع التانغرام السبع. كل ترتيب يملأ الشكل صحيح.',
  ),
  schema: zTangramConfig,

  createConfig: ({ catalog, preset }) => zTangramConfig.parse(startingConfig('tangram', catalog, preset)),
  instructions: (config, difficulty) => {
    const { strangers, turned } = forLevel(config.levels, difficulty);
    if (isFirst(config))
      return strangers > 0
        ? text('Fill the picture. Some pieces are left over.', 'Remplis l’image. Des pièces sont en trop.', 'نُكْمِلُ الصُّورَةَ. هُنَاكَ قِطَعٌ زَائِدَة.')
        : text('Put every piece in its place.', 'Mets chaque pièce à sa place.', 'نَضَعُ كُلَّ قِطْعَةٍ فِي مَكَانِهَا.');
    return turned
      ? text('Turn the pieces and fill the big shape.', 'Tourne les pièces et remplis la grande forme.', 'نُدِيرُ الْقِطَعَ وَنَمْلَأُ بِهَا الشَّكْلَ الْكَبِير.')
      : text('Fill the big shape with all seven pieces.', 'Remplis la grande forme avec les sept pièces.', 'نَمْلَأُ الشَّكْلَ الْكَبِيرَ بِالْقِطَعِ السَّبْع.');
  },
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Pieces', 'Pièces', 'القطع'),
      options: [
        { value: 'first', label: text('Circles, bars and triangles', 'Ronds, barres et triangles', 'دوائر وعصيّ ومثلثات') },
        { value: 'tangram', label: text('The seven pieces of the tangram', 'Les sept pièces du tangram', 'قطع التانغرام السبع') },
      ],
      get: (config) => config.mode,
      set: (config, mode) => ({ ...config, mode: mode as TangramConfig['mode'] }),
    },
    {
      id: 'themes', type: 'multi',
      label: text('Pictures', 'Images', 'الصور'),
      options: [
        { value: 'animals', label: text('Animals', 'Animaux', 'حيوانات') },
        { value: 'things', label: text('Things and people', 'Objets et personnages', 'أشياء وأشخاص') },
      ],
      get: (config) => config.themes,
      set: (config, themes) => ({ ...config, themes: themes as Theme[] }),
    },
    {
      id: 'guide', type: 'choice', level: true, visible: isTangram,
      label: text('Help on the board', 'Aide sur le plateau', 'المساعدة على اللوحة'),
      options: [
        { value: 'pieces', label: text('The outline of every piece', 'Le contour de chaque pièce', 'حدود كل قطعة') },
        { value: 'some', label: text('The outlines of a few pieces', 'Le contour de quelques pièces', 'حدود بعض القطع') },
        { value: 'shape', label: text('Only the figure', 'Seulement la figure', 'الشكل وحده') },
      ],
      get: (config, level) => config.levels[level].guide,
      set: (config, guide, level) => setLevel(config, level, { guide: guide as Level['guide'] }),
    },
    {
      id: 'turned', type: 'toggle', level: true, visible: isTangram,
      label: text('Pieces have to be turned', 'Les pièces sont à tourner', 'يجب تدوير القطع'),
      ...change('turned'),
    },
    {
      id: 'pieces', type: 'number', level: true, min: 2, max: 6, visible: isFirst,
      label: text('Pieces at most', 'Nombre maximal de pièces', 'أكبر عدد من القطع'),
      get: (config, level) => config.levels[level].pieces,
      set: (config, pieces, level) => setLevel(config, level, { pieces }),
    },
    {
      id: 'coloured', type: 'toggle', level: true, visible: isFirst,
      label: text('Places show the colour of their piece', 'Les places ont la couleur de leur pièce', 'للأماكن لون قطعها'),
      ...change('coloured'),
    },
    {
      id: 'strangers', type: 'number', level: true, min: 0, max: 3, visible: isFirst,
      label: text('Pieces that do not belong', 'Pièces en trop', 'قطع زائدة'),
      get: (config, level) => config.levels[level].strangers,
      set: (config, strangers, level) => setLevel(config, level, { strangers }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 12,
      label: text('Pictures to lay', 'Images à composer', 'عدد الصور'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],
  validate: (config) => {
    const issues: ConfigIssue[] = [];
    const warn = (en: string, fr: string, ar: string) => issues.push({ level: 'warning', message: text(en, fr, ar) });
    if (config.themes.length === 0) warn('No kind of picture is chosen, so all of them appear.', 'Aucun type d’image n’est choisi : ils apparaissent donc tous.', 'لم تُختر أي مجموعة صور، لذلك تظهر كلها.');
    const fewest = Math.min(...Object.values(PICTURES).filter(({ theme }) => config.themes.length === 0 || config.themes.includes(theme)).map(({ ease }) => ease));
    if (isFirst(config) && ([1, 2, 3] as const).some((level) => config.levels[level].pieces < fewest))
      warn(`The chosen pictures have at least ${fewest} pieces.`, `Les images choisies ont au moins ${fewest} pièces.`, `لا يقل عدد قطع الصور المختارة عن ${fewest}.`);
    return issues;
  },

  plan: (config, { difficulty, rules, rng }) => {
    const level = forLevel(config.levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    if (config.mode === 'first') {
      const { pieces, coloured, strangers } = level;
      return choose(rng, PICTURES, config, [pieces - 1, pieces], rounds, rules.shuffle).map((figure) => ({ mode: 'first', figure, coloured, strangers, seed: rng.int(1, 1e6) }));
    }
    const { guide, turned } = level;
    return choose(rng, FIGURES, config, guide === 'shape' ? [2, 3] : [1, 2], rounds, rules.shuffle).map((figure, round) => ({
      mode: 'tangram',
      figure,
      lines: linesFor(guide, round, rng),
      turns: [...BIG_ONES, ...OTHERS].map(() => (turned ? rng.int(1, 7) : 0)),
      flipped: turned && rng.int(0, 1) === 1,
    }));
  },

  suggest: () => ({ ideas: [], missing: [] }),
  // Nobody lays seven pieces with two hints, and whoever sees the whole answer has nothing left to do. So a hint helps with one piece, as often as wanted.
  help: (config) => (isTangram(config) ? 'tips' : 'answer'),
};
