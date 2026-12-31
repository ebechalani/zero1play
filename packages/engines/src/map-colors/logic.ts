import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const FORMS = ['map', 'net'] as const;
const SUPPLIES = ['spare', 'mixed', 'exact'] as const;
export type Form = (typeof FORMS)[number];
/** One colour more than needed, exactly as many, or the last rounds with exactly as many. */
type Supply = (typeof SUPPLIES)[number];
export const FEWEST = 4;
export const MOST = 16;

const zMapColorsConfig = z.object({
  form: z.enum(FORMS).default('map'),
  levels: zLevels(
    {
      /** Regions or lamps of the last round. The first ones have a few less. */
      places: z.number().int().min(FEWEST).max(MOST),
      colours: z.enum(SUPPLIES),
      rounds: z.number().int().min(1).max(20),
    },
    { 1: { places: 6, colours: 'mixed', rounds: 3 }, 2: { places: 10, colours: 'mixed', rounds: 3 }, 3: { places: 16, colours: 'exact', rounds: 3 } },
  ),
});
export type MapColorsConfig = z.output<typeof zMapColorsConfig>;

/** Plain data. The island or the net grows from the seed when it is shown. */
export interface MapColorsRound {
  form: Form;
  places: number;
  /** So many colours the board should need. */
  need: 3 | 4;
  /** No colour to spare. */
  exact: boolean;
  seed: number;
}

/** So many places the first round has less than the last one. */
const growth = (places: number) => Math.min(places - FEWEST, places <= 6 ? 1 : places <= 10 ? 2 : 3);

export const mapColors: EngineLogic<MapColorsConfig, MapColorsRound> = {
  id: 'map-colors',
  version: '1.0.0',
  name: text('Colour the map', 'Colorie la carte', 'لِنُلَوِّنِ الْخَرِيطَة'),
  description: text(
    'Children colour the regions of an island, or lamps on ropes, so that neighbours never have the same colour. A famous puzzle of mathematics that everybody can try.',
    'Les enfants colorient les régions d’une île, ou des lampes reliées par des cordes : deux voisines n’ont jamais la même couleur. Un célèbre problème de mathématiques à la portée de tous.',
    'يلون الأطفال مناطق جزيرة، أو مصابيح تربطها حبال، بحيث لا يكون لجارين اللون نفسه. لغز رياضي مشهور يستطيع الجميع تجربته.',
  ),
  schema: zMapColorsConfig,

  createConfig: ({ catalog, preset }) => zMapColorsConfig.parse(startingConfig('map-colors', catalog, preset)),
  instructions: ({ form }) =>
    form === 'map'
      ? text('Let’s paint the island. Neighbours get different colours!', 'Colorie l’île : deux voisins, deux couleurs !', 'لِنُلَوِّنِ الْجَزِيرَة: لِكُلِّ جَارَيْنِ لَوْنَانِ مُخْتَلِفَان!')
      : text('Let’s light the lamps. Two on one rope get different colours!', 'Allume les lampes : sur une même corde, deux couleurs !', 'لِنُضِئِ الْمَصَابِيح: عَلَى كُلِّ حَبْلٍ لَوْنَانِ مُخْتَلِفَان!'),
  resourceIds: () => [],
  slots: [],
  settings: [
    {
      id: 'form', type: 'choice',
      label: text('Board', 'Plateau', 'اللوح'),
      options: [
        { value: 'map', label: text('An island with regions', 'Une île avec des régions', 'جزيرة فيها مناطق') },
        { value: 'net', label: text('Lamps on ropes', 'Des lampes reliées par des cordes', 'مصابيح تربطها حبال') },
      ],
      get: ({ form }) => form,
      set: (config, form) => ({ ...config, form: form as Form }),
    },
    {
      id: 'places', type: 'number', level: true, min: FEWEST, max: MOST,
      label: text('Regions or lamps', 'Régions ou lampes', 'عدد المناطق أو المصابيح'),
      help: text('The last round has so many. The first ones have a few less.', 'C’est le nombre de la dernière manche. Les premières en ont un peu moins.', 'هذا عدد الجولة الأخيرة، وفي الجولات الأولى عدد أقل قليلًا.'),
      get: (config, level) => config.levels[level].places,
      set: (config, places, level) => setLevel(config, level, { places }),
    },
    {
      id: 'colours', type: 'choice', level: true,
      label: text('Colours', 'Couleurs', 'الألوان'),
      help: text('With a colour to spare it is easier. Without one, children have to think ahead.', 'Avec une couleur de plus, c’est plus facile. Sans elle, il faut réfléchir à l’avance.', 'مع لون إضافي تكون اللعبة أسهل، ومن دونه يحتاج الأطفال إلى التفكير مسبقًا.'),
      options: [
        { value: 'spare', label: text('One to spare', 'Une de plus que nécessaire', 'لون إضافي') },
        { value: 'mixed', label: text('First one to spare, then exactly enough', 'D’abord une de plus, puis juste assez', 'لون إضافي أولًا، ثم العدد اللازم فقط') },
        { value: 'exact', label: text('Exactly enough', 'Juste assez', 'العدد اللازم فقط') },
      ],
      get: (config, level) => config.levels[level].colours,
      set: (config, colours, level) => setLevel(config, level, { colours: colours as Supply }),
    },
  ],
  validate: () => [],

  plan: ({ form, levels }, { difficulty, rules, rng }) => {
    const { places: most, colours, rounds } = forLevel(levels, difficulty);
    const count = rules.rounds ?? rounds;
    return Array.from({ length: count }, (_, i): MapColorsRound => {
      const places = most - Math.round(growth(most) * (1 - (i + 1) / count));
      // Big islands that three colours are enough for are rare. Nets can be made with them in mind.
      const isSimple = places <= 6 || (i % 2 === 0 && (form === 'net' || places <= 13));
      return { form, places, need: isSimple ? 3 : 4, exact: colours === 'exact' || (colours === 'mixed' && i >= Math.ceil((2 * count) / 3)), seed: rng.int(1, 999_999) };
    });
  },
  suggest: () => ({ ideas: [], missing: [] }),
};
