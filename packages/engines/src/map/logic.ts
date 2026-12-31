import { forLevel, type Difficulty, type EngineLogic, type PlanContext } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text } from '../kit/pictures.ts';
import { countriesOf, REGIONS, WONDERS, type Region } from './countries.ts';
import { CONTINENTS, GUESTS, HABITATS, homesOf, type By } from './homes.ts';
import { herdsFor, OCEANS, setsFor, wondersFit, type Lodger } from './plan.ts';

const TOPICS = ['continents', 'countries', 'lebanon', 'animals', 'buildings'] as const;
type Topic = (typeof TOPICS)[number];
export const GOVERNORATES = ['beirut', 'mount-lebanon', 'north', 'akkar', 'beqaa', 'baalbek-hermel', 'south', 'nabatieh'] as const;

const zMapConfig = z.object({
  topic: z.enum(TOPICS).default('continents'),
  region: z.enum(REGIONS).default('mediterranean'),
  /** Put pieces into the map, look for places, or one after the other. */
  task: z.enum(['both', 'put', 'find']).default('both'),
  /** Animals from the library. */
  items: zIds(60),
  /** Also the animals that this game brings along. */
  guests: z.boolean().default(true),
  levels: zLevels(
    {
      /** How many pieces there are in one round. The last round has more. */
      parts: z.number().int().min(2).max(6),
      /** How well a country has to be known: 1 is near or big, 3 needs an atlas. */
      reach: z.number().int().min(1).max(3),
      /** Empty places show the colour of their piece. */
      colours: z.boolean(),
      /** Pieces have the shape of the land. Without it there is only the name. */
      shapes: z.boolean(),
      oceans: z.boolean(),
      capitals: z.boolean(),
      by: z.enum(['habitat', 'continent']),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { parts: 3, reach: 1, colours: true, shapes: true, oceans: false, capitals: false, by: 'habitat', rounds: 4 },
      2: { parts: 4, reach: 2, colours: false, shapes: true, oceans: true, capitals: false, by: 'habitat', rounds: 5 },
      3: { parts: 5, reach: 3, colours: false, shapes: false, oceans: true, capitals: true, by: 'continent', rounds: 6 },
    },
  ),
});
export type MapConfig = z.output<typeof zMapConfig>;
type Level = MapConfig['levels'][Difficulty];

export interface LandRound {
  kind: 'put' | 'find';
  /** Which map. */
  map: Region | 'continents' | 'lebanon';
  ids: string[];
  /** The names are those of the capitals. */
  capitals: boolean;
  colours: boolean;
  shapes: boolean;
}
export interface AnimalRound {
  kind: 'animals';
  by: By;
  places: string[];
  things: Lodger[];
}
export interface WonderRound {
  kind: 'wonders';
  ids: string[];
  colours: boolean;
  /** The countries on the map have names. */
  names: boolean;
}
export type MapRound = LandRound | AnimalRound | WonderRound;

export const GUEST = 'guest:';
function lodgersOf({ items, guests }: MapConfig, by: By, ctx: Pick<PlanContext, 'resource'>): Lodger[] {
  const own = Object.entries(GUESTS).map(([id, homes]) => ({ id: `${GUEST}${id}`, homes: homes[by] }));
  return [...available(items, ctx).filter(isPicture).map((resource) => ({ id: resource.id, homes: homesOf(resource, by) })), ...(guests ? own : [])].filter(({ homes }) => homes.length > 0);
}
const placesIn = (lodgers: Lodger[]) => new Set(lodgers.flatMap(({ homes }) => homes)).size;

/** Rounds grow a little, and the last one is the biggest. */
const growing = (rounds: number, parts: number, most: number) =>
  Array.from({ length: rounds }, (_, i) => Math.min(most, parts + (rounds === 1 ? 0 : i === rounds - 1 ? 3 : i >= rounds / 2 ? 1 : 0)));

const TOPIC_NAMES: Record<Topic, ReturnType<typeof text>> = {
  continents: text('Continents and oceans', 'Continents et océans', 'القارات والمحيطات'),
  countries: text('Countries', 'Pays', 'البلدان'),
  lebanon: text('Governorates of Lebanon', 'Gouvernorats du Liban', 'محافظات لبنان'),
  animals: text('Where animals live', 'Où vivent les animaux', 'أين تعيش الحيوانات'),
  buildings: text('Famous places', 'Lieux célèbres', 'أماكن شهيرة'),
};
const REGION_NAMES: Record<Region, ReturnType<typeof text>> = {
  mediterranean: text('Around the Mediterranean', 'Autour de la Méditerranée', 'حول البحر المتوسط'),
  arab: text('The Arab world', 'Le monde arabe', 'العالم العربي'),
  europe: text('Europe', 'Europe', 'أوروبا'),
  africa: text('Africa', 'Afrique', 'إفريقيا'),
  asia: text('Asia', 'Asie', 'آسيا'),
  'north-america': text('North America', 'Amérique du Nord', 'أميركا الشمالية'),
  'south-america': text('South America', 'Amérique du Sud', 'أميركا الجنوبية'),
  world: text('The whole world', 'Le monde entier', 'العالم كله'),
};

const isAbout = (...topics: Topic[]) => (config: MapConfig) => topics.includes(config.topic);
/** Reads and writes one value of a level. */
const inLevel = <Key extends keyof Level>(key: Key) => ({
  level: true as const,
  get: (config: MapConfig, level: Difficulty) => config.levels[level][key],
  set: (config: MapConfig, value: Level[Key], level: Difficulty) => setLevel(config, level, { [key]: value } as Partial<Level>),
});

export const map: EngineLogic<MapConfig, MapRound> = {
  id: 'map',
  version: '1.0.0',
  name: text('On the map', 'Sur la carte', 'عَلَى الْخَرِيطَة'),
  description: text(
    'Put continents, countries, animals and famous places on the map, and find them again.',
    'Placer sur la carte des continents, des pays, des animaux et des lieux célèbres, puis les retrouver.',
    'وضع القارات والبلدان والحيوانات والأماكن الشهيرة على الخريطة، ثم البحث عنها.',
  ),
  schema: zMapConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zMapConfig.parse({ ...startingConfig('map', catalog, preset), items: resources.filter(({ kind }) => kind === 'animal').map(({ id }) => id) }),
  instructions: ({ topic, task }, level, round) =>
    topic === 'animals' ? text('Where do the animals live?', 'Où vivent les animaux ?', 'أَيْنَ تَعِيشُ الْحَيَوَانَات؟')
    : topic === 'buildings' ? text('Every famous place has its country.', 'Chaque lieu célèbre a son pays.', 'لِكُلِّ مَكَانٍ شَهِيرٍ بَلَدُه.')
    : (round?.kind ?? task) === 'find' ? text('Listen, and touch the right place.', 'Écoute, puis touche le bon endroit.', 'نَسْمَعُ ثُمَّ نَلْمِسُ الْمَكَانَ الصَّحِيح.')
    : level === 3 ? text('Do you know the map?', 'Tu t’y retrouves sur la carte ?', 'هَلْ نَعْرِفُ كُلَّ الْأَمَاكِن؟')
    : (round?.kind ?? task) === 'both' ? text('Where does it belong on the map?', 'Où est-ce, sur la carte ?', 'أَيْنَ مَكَانُهُ عَلَى الْخَرِيطَة؟')
    : text('Put every piece in its place on the map.', 'Mets chaque pièce à sa place sur la carte.', 'نَضَعُ كُلَّ قِطْعَةٍ فِي مَكَانِهَا عَلَى الْخَرِيطَة.'),
  resourceIds: ({ topic, items }) => (topic === 'animals' ? items : []),

  slots: [
    {
      id: 'items',
      label: text('Animals', 'Animaux', 'الحيوانات'),
      help: text(
        'Each needs the fact “habitat”, or a continent among its keywords. Some animals come with the game.',
        'Chacun a besoin de l’information « milieu de vie », ou d’un continent parmi ses mots-clés. Le jeu apporte aussi quelques animaux.',
        'يحتاج كل حيوان إلى معلومة «مكان العيش»، أو إلى قارة بين كلماته المفتاحية. وتأتي مع اللعبة حيوانات أخرى.',
      ),
      kinds: ['animal'],
      min: 0,
      max: 60,
      needs: ({ topic }) => (topic === 'animals' ? 0 : null),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'topic', type: 'choice',
      label: text('What the map is about', 'Sujet de la carte', 'موضوع الخريطة'),
      options: TOPICS.map((value) => ({ value, label: TOPIC_NAMES[value] })),
      get: ({ topic }) => topic,
      set: (config, topic) => ({ ...config, topic: topic as Topic }),
    },
    {
      id: 'region', type: 'choice',
      label: text('Part of the world', 'Région du monde', 'المنطقة'),
      options: REGIONS.map((value) => ({ value, label: REGION_NAMES[value] })),
      visible: isAbout('countries'),
      get: ({ region }) => region,
      set: (config, region) => ({ ...config, region: region as Region }),
    },
    {
      id: 'task', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'both', label: text('Both, one after the other', 'Les deux, tour à tour', 'الاثنان بالتناوب') },
        { value: 'put', label: text('Put the pieces in place', 'Placer les pièces', 'وضع القطع في أماكنها') },
        { value: 'find', label: text('Find the place that is asked for', 'Trouver l’endroit demandé', 'إيجاد المكان المطلوب') },
      ],
      visible: isAbout('continents', 'countries', 'lebanon'),
      get: ({ task }) => task,
      set: (config, task) => ({ ...config, task: task as MapConfig['task'] }),
    },
    {
      id: 'guests', type: 'toggle',
      label: text('Also the animals of this game', 'Ajouter les animaux du jeu', 'إضافة حيوانات اللعبة'),
      help: text('Polar bear, panda, toucan, kangaroo, llama and bison.', 'Ours polaire, panda, toucan, kangourou, lama et bison.', 'الدب القطبي والباندا والطوقان والكنغر واللاما والبيسون.'),
      visible: isAbout('animals'),
      get: ({ guests }) => guests,
      set: (config, guests) => ({ ...config, guests }),
    },
    {
      id: 'parts', type: 'number', min: 2, max: 6, ...inLevel('parts'),
      label: text('Pieces in one round', 'Pièces par manche', 'عدد القطع في كل جولة'),
      help: text('The last round has a few more.', 'La dernière manche en compte quelques-unes de plus.', 'تزيد الجولة الأخيرة بضع قطع.'),
    },
    {
      id: 'reach', type: 'number', min: 1, max: 3, ...inLevel('reach'),
      label: text('Countries: 1 well known, 2 more, 3 many', 'Pays : 1 très connus, 2 davantage, 3 nombreux', 'البلدان: 1 الأشهر، 2 أكثر، 3 كثيرة'),
      visible: isAbout('countries'),
    },
    {
      id: 'by', type: 'choice', ...inLevel('by'),
      label: text('Animals go to', 'Les animaux rejoignent', 'توضع الحيوانات في'),
      options: [
        { value: 'habitat', label: text('their habitat', 'leur milieu de vie', 'بيئتها') },
        { value: 'continent', label: text('their continent', 'leur continent', 'قارتها') },
      ],
      visible: isAbout('animals'),
      set: (config, by, level) => setLevel(config, level, { by: by as By }),
    },
    {
      id: 'shapes', type: 'toggle', ...inLevel('shapes'),
      label: text('Pieces show the shape of the land', 'Les pièces ont la forme du pays', 'القطع على شكل البلد'),
      help: text('Without it, children place names.', 'Sinon, les enfants placent des noms.', 'من دون ذلك يضع الأطفال الأسماء.'),
      visible: isAbout('continents', 'countries', 'lebanon'),
    },
    {
      id: 'colours', type: 'toggle', ...inLevel('colours'),
      label: text('Places show the colour of their piece', 'L’emplacement a la couleur de la pièce', 'المكان بلون قطعته'),
      visible: isAbout('continents', 'countries', 'lebanon', 'buildings'),
    },
    {
      id: 'oceans', type: 'toggle', ...inLevel('oceans'),
      label: text('Also oceans', 'Aussi les océans', 'المحيطات أيضًا'),
      visible: isAbout('continents'),
    },
    {
      id: 'capitals', type: 'toggle', ...inLevel('capitals'),
      label: text('Also the capitals of the governorates', 'Aussi les chefs-lieux', 'مراكز المحافظات أيضًا'),
      visible: isAbout('lebanon'),
    },
    {
      id: 'rounds', type: 'number', min: 1, max: 20, ...inLevel('rounds'),
      label: text('Rounds', 'Manches', 'الجولات'),
    },
  ],

  validate: (config, ctx) => {
    if (config.topic !== 'animals') return [];
    const { by } = forLevel(config.levels, ctx.difficulty);
    const homeless = available(config.items, ctx).filter((resource) => homesOf(resource, by).length === 0);
    const hint = by === 'habitat'
      ? text('Some animals have no habitat on this map, so they do not appear.', 'Certains animaux n’ont pas de milieu de vie sur cette carte : ils n’apparaissent pas.', 'بعض الحيوانات ليس لها بيئة على هذه الخريطة، فلا تظهر.')
      : text('Some animals live on many continents, so they do not appear at this level.', 'Certains animaux vivent sur plusieurs continents : ils n’apparaissent pas à ce niveau.', 'بعض الحيوانات تعيش في قارات كثيرة، فلا تظهر في هذا المستوى.');
    if (placesIn(lodgersOf(config, by, ctx)) < 2)
      return [{ level: 'error', slotId: 'items', message: text('Add animals that live in at least two different places.', 'Ajoutez des animaux qui vivent dans au moins deux endroits différents.', 'أضف حيوانات تعيش في مكانين مختلفين على الأقل.') }];
    return by === 'habitat' && homeless.length > 0 ? [{ level: 'warning', slotId: 'items', message: hint }] : [];
  },

  plan: (config, ctx) => {
    const { rng, rules: { shuffle, ...rules }, difficulty } = ctx;
    const level = forLevel(config.levels, difficulty);
    const rounds = rules.rounds ?? level.rounds;
    const { colours, shapes, parts } = level;
    if (config.topic === 'animals') {
      const lodgers = lodgersOf(config, level.by, ctx);
      const most = level.by === 'habitat' ? HABITATS.length : CONTINENTS.length;
      if (placesIn(lodgers) < 2) return [];
      const counts = growing(rounds, parts, 7).map((count) => ({ places: Math.min(most, Math.max(2, Math.ceil(count * 0.8))), things: Math.min(7, count + 1) }));
      return herdsFor(rng, lodgers, counts, shuffle).map((herd) => ({ kind: 'animals', by: level.by, ...herd }));
    }
    if (config.topic === 'buildings') {
      const sets = setsFor(rng, 'world', Object.keys(WONDERS), growing(rounds, parts, 6), { shuffle, first: 'baalbek', fits: wondersFit });
      return sets.map((ids) => ({ kind: 'wonders', ids, colours, names: difficulty < 3 }));
    }
    const isWorld = config.topic === 'continents';
    const where = isWorld ? 'continents' : config.topic === 'lebanon' ? 'lebanon' : config.region;
    // At the first level the ice at the lower edge can wait.
    const pool = isWorld ? [...CONTINENTS.filter((id) => level.oceans || id !== 'antarctica'), ...(level.oceans ? Object.keys(OCEANS) : [])]
      : config.topic === 'lebanon' ? [...GOVERNORATES] : countriesOf(config.region, level.reach);
    return setsFor(rng, where, pool, growing(rounds, parts, 8), { shuffle, first: config.topic === 'countries' ? 'lb' : undefined }).map((ids, i) => ({
      kind: config.task === 'both' ? (i % 2 === 1 && i < rounds - 1 ? 'find' : 'put') : config.task,
      map: where, ids, colours, shapes,
      // Names first, then the towns.
      capitals: config.topic === 'lebanon' && level.capitals && i % 4 >= 2,
    }));
  },

  suggest: ({ resources, catalog }) => {
    const animals = resources.filter(({ kind }) => kind === 'animal');
    const settled = animals.filter((animal) => homesOf(animal, 'habitat').length > 0);
    const title = text('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيشُ هٰذِهِ الْحَيَوَانَات؟');
    return {
      ideas: settled.length === 0 ? [] : [
        {
          id: 'map:animals', templateId: 'where-do-they-live', engineId: 'map', title,
          reason: text('We know where these animals live.', 'On sait où vivent ces animaux.', 'نعرف أين تعيش هذه الحيوانات.'),
          config: map.createConfig({ resources: settled, catalog, preset: { topic: 'animals' } }) as unknown as Record<string, unknown>,
          score: Math.min(0.7, 0.3 + settled.length * 0.08),
        },
      ],
      missing: animals.filter(({ attributes }) => attributes.habitat === undefined).map(({ id }) => ({ resourceId: id, field: { kind: 'attribute' as const, attributeId: 'habitat' }, unlocks: title })),
    };
  },
};
