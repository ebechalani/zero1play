import { forLevel, type EngineLogic, type Rng } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { targetsFor, text } from '../kit/pictures.ts';
import { TO_COPY, TO_LAY, TO_MIRROR, TO_REFLECT } from './motifs.ts';

const MODES = ['free', 'copy', 'mirror', 'mosaic'] as const;
const SIZES = ['small', 'medium', 'large'] as const;
const MOTIFS = ['mixed', 'pictures', 'patterns'] as const;
export type Mode = (typeof MODES)[number];
/** Squares on a side: 3 to 4, 5 to 6, 7 to 8. A mosaic has 4 to 6 places, 9, or 12 to 16. */
export type Size = (typeof SIZES)[number];

const zGridPaintConfig = z.object({
  mode: z.enum(MODES).default('copy'),
  /** What there is to paint. Free painting has nothing to follow. */
  motifs: z.enum(MOTIFS).default('mixed'),
  levels: zLevels(
    {
      size: z.enum(SIZES),
      /** Colours to choose from. */
      colours: z.number().int().min(2).max(4),
      /** The mirror also lies like a lake. */
      lying: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { size: 'small', colours: 2, lying: false, rounds: 4 },
      2: { size: 'medium', colours: 3, lying: false, rounds: 4 },
      3: { size: 'large', colours: 4, lying: true, rounds: 4 },
    },
  ),
});
export type GridPaintConfig = z.output<typeof zGridPaintConfig>;

export type Side = 'left' | 'right' | 'top' | 'bottom';

/** Plain data. Pictures have an id, and whatever is invented grows from the seed. */
export interface GridPaintRound {
  mode: Mode;
  size: Size;
  seed: number;
  /** A picture of `pictures.ts` or `mosaics.ts`. Null for an invented pattern, and in free painting. */
  motif: string | null;
  colours: number;
  /** The half that is there from the beginning. Only with a mirror. */
  given: Side | null;
  /** In free painting: how many mirrors paint along. */
  mirrors: 0 | 1 | 2;
}

const newSeed = (rng: Rng) => rng.int(1, 999_999);

/** A handful of pictures, from easy to hard. */
function choose(rng: Rng, easyFirst: string[], count: number, shuffle: boolean): string[] {
  const chosen = targetsFor(rng, easyFirst, count, shuffle);
  // With repetitions the same picture would come twice in a row.
  return shuffle && count <= easyFirst.length ? chosen.sort((a, b) => easyFirst.indexOf(a) - easyFirst.indexOf(b)) : chosen;
}

/** Ids of pictures, and null wherever a pattern is invented. Between pictures, every third one is. */
function motifsFor(rng: Rng, motifs: GridPaintConfig['motifs'], easyFirst: string[], count: number, shuffle: boolean): (string | null)[] {
  const isInvented = (round: number) => motifs === 'patterns' || easyFirst.length === 0 || (motifs === 'mixed' && round % 3 === 1);
  const places = Array.from({ length: count }, (_, round) => isInvented(round));
  const pictures = choose(rng, easyFirst, places.filter((invented) => !invented).length, shuffle);
  return places.map((invented) => (invented ? null : pictures.shift()!));
}

const isFree = ({ mode }: GridPaintConfig) => mode === 'free';
const isPainted = ({ mode }: GridPaintConfig) => mode === 'copy' || mode === 'mirror';

const INSTRUCTIONS: Record<Mode, ReturnType<typeof text>> = {
  free: text('Let’s paint the squares!', 'Colorions les cases !', 'لِنُلَوِّنِ الْمُرَبَّعَات!'),
  copy: text('Paint the same picture.', 'Peins la même image.', 'لِنَرْسُمِ الصُّورَةَ نَفْسَهَا.'),
  mirror: text('Paint what the mirror shows.', 'Peins ce que montre le miroir.', 'لِنَرْسُمْ مَا يَظْهَرُ فِي الْمِرْآة.'),
  mosaic: text('Lay the same mosaic.', 'Refais la même mosaïque.', 'لِنَصْنَعِ الْفُسَيْفِسَاءَ نَفْسَهَا.'),
};

export const gridPaint: EngineLogic<GridPaintConfig, GridPaintRound> = {
  id: 'grid-paint',
  version: '1.0.0',
  name: text('Paint the squares', 'Colorie les cases', 'لِنُلَوِّنِ الْمُرَبَّعَات'),
  description: text(
    'Pictures made of squares: paint freely, copy a pattern, complete the mirror image or lay a mosaic.',
    'Des images faites de cases : peindre librement, reproduire un modèle, compléter une image en miroir ou refaire une mosaïque.',
    'صور من مربعات: تلوين حر، أو نقل نموذج، أو إكمال صورة منعكسة، أو صنع فسيفساء.',
  ),
  schema: zGridPaintConfig,

  createConfig: ({ catalog, preset }) => zGridPaintConfig.parse(startingConfig('grid-paint', catalog, preset)),
  instructions: ({ mode }) => INSTRUCTIONS[mode],
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Task', 'Activité', 'المهمة'),
      options: [
        { value: 'free', label: text('Paint freely', 'Peindre librement', 'تلوين حر') },
        { value: 'copy', label: text('Copy a pattern', 'Reproduire un modèle', 'نقل نموذج') },
        { value: 'mirror', label: text('Paint the mirror image', 'Peindre l’image en miroir', 'رسم الصورة المنعكسة') },
        { value: 'mosaic', label: text('Lay a mosaic', 'Refaire une mosaïque', 'صنع فسيفساء') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as Mode }),
    },
    {
      id: 'motifs', type: 'choice',
      label: text('Motifs', 'Motifs', 'الرسوم'),
      help: text(
        'Pictures show a thing, such as a house. Patterns are stripes, chequers and shapes, and there is always a new one.',
        'Les images représentent un objet, par exemple une maison. Les motifs sont des rayures, des damiers et des formes, toujours nouveaux.',
        'الصور تمثل شيئًا، مثل بيت. أما الزخارف فهي خطوط ومربعات وأشكال تتجدد دائمًا.',
      ),
      visible: (config) => !isFree(config),
      options: [
        { value: 'mixed', label: text('Both', 'Les deux', 'كلاهما') },
        { value: 'pictures', label: text('Pictures', 'Images', 'صور') },
        { value: 'patterns', label: text('Patterns', 'Motifs géométriques', 'زخارف') },
      ],
      get: ({ motifs }) => motifs,
      set: (config, motifs) => ({ ...config, motifs: motifs as GridPaintConfig['motifs'] }),
    },
    {
      id: 'size', type: 'choice', level: true,
      label: text('Size of the pictures', 'Taille des images', 'حجم الصور'),
      options: [
        { value: 'small', label: text('Small: 3 to 4 squares wide', 'Petite : 3 à 4 cases de large', 'صغير: من 3 إلى 4 مربعات عرضًا') },
        { value: 'medium', label: text('Medium: 5 to 6 squares wide', 'Moyenne : 5 à 6 cases de large', 'متوسط: من 5 إلى 6 مربعات عرضًا') },
        { value: 'large', label: text('Large: 7 to 8 squares wide', 'Grande : 7 à 8 cases de large', 'كبير: من 7 إلى 8 مربعات عرضًا') },
      ],
      get: (config, level) => config.levels[level].size,
      set: (config, size, level) => setLevel(config, level, { size: size as Size }),
    },
    {
      id: 'colours', type: 'number', level: true, min: 2, max: 4,
      label: text('Colours to choose from', 'Couleurs proposées', 'عدد الألوان المتاحة'),
      visible: isPainted,
      get: (config, level) => config.levels[level].colours,
      set: (config, colours, level) => setLevel(config, level, { colours }),
    },
    {
      id: 'lying', type: 'toggle', level: true,
      label: text('Also with a horizontal mirror', 'Aussi avec un miroir horizontal', 'أيضًا مع مرآة أفقية'),
      visible: ({ mode }) => mode === 'mirror',
      get: (config, level) => config.levels[level].lying,
      set: (config, lying, level) => setLevel(config, level, { lying }),
    },
  ],
  validate: ({ mode, motifs, levels }) => {
    const misses = ({ size, colours, lying }: GridPaintConfig['levels'][1]) => lying && (size !== 'large' || !TO_REFLECT.slice(0, colours).some((ids) => ids.length > 0));
    return mode === 'mirror' && motifs === 'pictures' && Object.values(levels).some(misses)
      ? [{
          level: 'warning',
          message: text(
            'With a horizontal mirror there are pictures only at the large size and with at least 3 colours. Otherwise patterns appear.',
            'Avec un miroir horizontal, il n’y a des images qu’en grande taille et avec au moins 3 couleurs. Sinon, ce sont des motifs géométriques qui apparaissent.',
            'للمرآة الأفقية صور في الحجم الكبير فقط ومع 3 ألوان على الأقل. وإلا ظهرت زخارف بدلًا منها.',
          ),
        }]
      : [];
  },

  plan: (config, { difficulty, rules, rng }) => {
    const { size, colours, lying, rounds } = forLevel(config.levels, difficulty);
    const { mode, motifs } = config;
    const count = rules.rounds ?? rounds;
    const base = { mode, size, colours, given: null, mirrors: 0 } as const;
    const flat = (byColours: string[][]) => byColours.slice(0, colours).flat();

    if (mode === 'free') {
      // Something new in every round: from the second one on, a mirror paints along on the big board.
      return Array.from({ length: count }, (_, round) => ({ ...base, seed: newSeed(rng), motif: null, mirrors: size === 'large' ? ((1 + (round % 2)) as 1 | 2) : 0 }));
    }
    if (mode !== 'mirror') {
      const easyFirst = mode === 'copy' ? flat(TO_COPY[size]) : TO_LAY[size];
      return motifsFor(rng, motifs, easyFirst, count, rules.shuffle).map((motif) => ({ ...base, seed: newSeed(rng), motif }));
    }
    // Every other mirror lies. Those that stand upright have the given half on the left first.
    const lies = Array.from({ length: count }, (_, round) => lying && round % 2 === 1);
    const lakes = size === 'large' ? flat(TO_REFLECT) : [];
    const upright = motifsFor(rng, motifs, flat(TO_MIRROR[size]), lies.filter((lie) => !lie).length, rules.shuffle);
    const reflected = motifs === 'patterns' ? [] : choose(rng, lakes, lies.filter(Boolean).length, rules.shuffle);
    const swaps = (round: number) => size !== 'small' && Math.floor(round / 2) % 2 === 1;
    return lies.map((lie, round) => {
      const motif = (lie ? reflected : upright).shift() ?? null;
      const given: Side = lie ? (swaps(round) && motif === null ? 'bottom' : 'top') : (lying ? swaps(round) : round % 2 === 1 && size !== 'small') ? 'right' : 'left';
      return { ...base, seed: newSeed(rng), motif, given };
    });
  },

  suggest: () => ({ ideas: [], missing: [] }),
  // Free painting on paper is an empty sheet.
  printable: (config) => !isFree(config),
  help: (config) => (isFree(config) ? 'none' : 'answer'),
};

