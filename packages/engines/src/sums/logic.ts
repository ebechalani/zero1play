import { forLevel, type EngineLogic, type LocalizedText, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, text } from '../kit/pictures.ts';
import { HAT_STORIES, planHat, type HatRound } from './hat.ts';
import { choicesFor, makeSums, SIGNS, type Sign, type Sum } from './sums.ts';
import { planTen, TEN_WAYS, type TenRound, type TenWay } from './ten.ts';

export const SUMS_MODES = ['rocket', 'ten', 'hat'] as const;
export type SumsMode = (typeof SUMS_MODES)[number];

/** Every one once, in the usual order. */
const zSeveral = <T extends z.ZodType>(item: T) => z.array(item).min(1).max(20).transform((list) => [...new Set(list)].sort((a, b) => ORDER.indexOf(String(a)) - ORDER.indexOf(String(b))));
const TABLES = Array.from({ length: 12 }, (_, i) => i + 1);
const ORDER = [...SIGNS, ...TABLES].map(String);

const zSumsConfig = z.object({
  mode: z.enum(SUMS_MODES).default('rocket'),
  signs: zSeveral(z.enum(SIGNS)).default(['plus']),
  /** A pale rocket shows how fast the best flight was. */
  best: z.boolean().default(false),
  /** What goes into the hat. */
  items: zIds(40),
  levels: zLevels(
    {
      flights: z.number().int().min(1).max(5),
      sums: z.number().int().min(5).max(20),
      upTo: z.number().int().min(5).max(100),
      tables: zSeveral(z.number().int().min(1).max(12)),
      answer: z.enum(['balloons', 'pad']),
      ten: z.enum(TEN_WAYS),
      story: z.enum(HAT_STORIES),
      colours: z.boolean(),
      most: z.number().int().min(4).max(12),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { flights: 1, sums: 10, upTo: 10, tables: [2, 5, 10], answer: 'balloons', ten: 'friends', story: 'plus', colours: false, most: 6, rounds: 6 },
      2: { flights: 1, sums: 10, upTo: 20, tables: [2, 3, 4, 5, 10], answer: 'pad', ten: 'pairs', story: 'minus', colours: false, most: 9, rounds: 6 },
      3: { flights: 1, sums: 10, upTo: 100, tables: [2, 3, 4, 5, 6, 7, 8, 9, 10], answer: 'pad', ten: 'split', story: 'both', colours: true, most: 12, rounds: 6 },
    },
  ),
});
export type SumsConfig = z.output<typeof zSumsConfig>;
export type SumsLevel = SumsConfig['levels'][1];

/** One flight. It flies to another place each time. */
export interface RocketRound {
  mode: 'rocket';
  sums: (Sum & { choices: number[] })[];
  answer: SumsLevel['answer'];
  /** Which planet it lands on: 0 to 3. */
  goal: number;
  /** For more sums of the same kind on paper. */
  seed: number;
}
export type SumsRound = RocketRound | TenRound | HatRound;

/** With three balloons there is still something to think about, and none of them is small. */
const BALLOONS = 3;
export const limitsOf = ({ signs }: SumsConfig, { upTo, tables }: SumsLevel) => ({ signs, upTo, tables });

/** The digits of the answer and of its neighbour: a pad with nothing else leaves two answers. */
export const twoLeft = (answer: number) => [...new Set(`${answer}${answer % 10 === 9 ? answer - 1 : answer + 1}`)];

const isThing = ({ kind }: Resource) => kind === 'object' || kind === 'animal' || kind === 'shape';
const isRocket = ({ mode }: SumsConfig) => mode === 'rocket';
const isTen = ({ mode }: SumsConfig) => mode === 'ten';
const isHat = ({ mode }: SumsConfig) => mode === 'hat';
const has = (config: SumsConfig, ...signs: Sign[]) => isRocket(config) && signs.some((sign) => config.signs.includes(sign));

const LIFT = text('Every right answer lifts the rocket!', 'Chaque bonne réponse fait monter la fusée !', 'كُلُّ جَوَابٍ صَحِيحٍ يَرْفَعُ الصَّارُوخ!');
const HOW_MANY = text('How many are inside?', 'Combien dedans ?', 'كَمْ فِي الدَّاخِل؟');
/** Filling a box, looking for friends and stopping on the way are three different things to do. */
const TEN: Record<TenWay, LocalizedText> = {
  friends: text('Let’s make ten!', 'On fait dix !', 'لِنُكَوِّنِ الْعَدَدَ عَشَرَة!'),
  pairs: text('Which two make ten together?', 'Lesquels font dix ensemble ?', 'أَيُّ عَدَدَيْنِ مَجْمُوعُهُمَا عَشَرَة؟'),
  split: text('First we fill up the ten!', 'D’abord, on complète la dizaine !', 'نُكْمِلُ الْعَشَرَةَ أَوَّلًا!'),
};

export const sums: EngineLogic<SumsConfig, SumsRound> = {
  id: 'sums',
  version: '1.0.0',
  name: text('Quick sums', 'Calcul mental', 'الْحِسَابُ الذِّهْنِيّ'),
  description: text(
    'Children calculate in their heads: they lift a rocket, fill up tens and count what is hidden in a hat. There is never a clock that runs out.',
    'Les enfants calculent de tête : ils font monter une fusée, complètent des dizaines et devinent ce que cache un chapeau. Jamais de compte à rebours.',
    'يحسب الأطفال ذهنيًا: يرفعون صاروخًا، ويكمّلون العشرة، ويعرفون ما يختبئ في قبعة. لا يوجد أبدًا وقت محدود.',
  ),
  schema: zSumsConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zSumsConfig.parse({ ...startingConfig('sums', catalog, preset), items: resources.filter(isThing).map(({ id }) => id).slice(0, 40) }),
  instructions: ({ mode, levels }, difficulty) => (mode === 'rocket' ? LIFT : mode === 'hat' ? HOW_MANY : TEN[forLevel(levels, difficulty).ten]),
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Things for the hat', 'Objets pour le chapeau', 'أشياء للقبعة'),
      help: text('Only the magic hat uses these pictures. Without any, stars go into it.', 'Seul le chapeau magique utilise ces images. Sans image, on y met des étoiles.', 'القبعة السحرية وحدها تستخدم هذه الصور. من دون صور ندخل فيها نجومًا.'),
      kinds: ['object', 'animal', 'shape'],
      min: 0,
      max: 40,
      needs: ({ mode }) => (mode === 'hat' ? 0 : null),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Game', 'Jeu', 'اللعبة'),
      options: [
        { value: 'rocket', label: text('Sums that lift a rocket', 'Des calculs pour la fusée', 'مسائل ترفع الصاروخ') },
        { value: 'ten', label: text('Friends of ten', 'Les amis de dix', 'أصدقاء العشرة') },
        { value: 'hat', label: text('The magic hat', 'Le chapeau magique', 'القبعة السحرية') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as SumsMode }),
    },
    {
      id: 'signs', type: 'multi', visible: isRocket,
      label: text('Kinds of sums', 'Opérations', 'العمليات'),
      options: [
        { value: 'plus', label: text('Plus', 'Additions', 'الجمع') },
        { value: 'minus', label: text('Minus', 'Soustractions', 'الطرح') },
        { value: 'times', label: text('Times', 'Multiplications', 'الضرب') },
        { value: 'divided', label: text('Divided by', 'Divisions', 'القسمة') },
      ],
      get: ({ signs }) => signs,
      set: (config, signs) => (signs.length > 0 ? { ...config, signs: signs as Sign[] } : config),
    },
    {
      id: 'upTo', type: 'number', level: true, min: 5, max: 100, step: 5, visible: (config) => has(config, 'plus', 'minus'),
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      get: ({ levels }, level) => levels[level].upTo,
      set: (config, upTo, level) => setLevel(config, level, { upTo }),
    },
    {
      id: 'tables', type: 'multi', level: true, visible: (config) => has(config, 'times', 'divided'),
      label: text('Times tables', 'Tables de multiplication', 'جداول الضرب'),
      options: TABLES.map((table) => ({ value: String(table), label: text(String(table), String(table), String(table)) })),
      get: ({ levels }, level) => levels[level].tables.map(String),
      set: (config, tables, level) => (tables.length > 0 ? setLevel(config, level, { tables: tables.map(Number) }) : config),
    },
    {
      id: 'answer', type: 'choice', level: true, visible: isRocket,
      label: text('How children answer', 'Façon de répondre', 'طريقة الإجابة'),
      options: [
        { value: 'balloons', label: text('Choose one of three balloons', 'Choisir un ballon parmi trois', 'اختيار بالون من ثلاثة') },
        { value: 'pad', label: text('Type the number', 'Taper le nombre', 'كتابة العدد') },
      ],
      get: ({ levels }, level) => levels[level].answer,
      set: (config, answer, level) => setLevel(config, level, { answer: answer as SumsLevel['answer'] }),
    },
    {
      id: 'best', type: 'toggle', visible: isRocket,
      label: text('Against my own best', 'Contre mon record', 'سباق مع أفضل رحلة لي'),
      help: text(
        'A pale rocket shows how fast the best flight was since the app was opened. Nothing runs out.',
        'Une fusée pâle montre la vitesse du meilleur vol depuis l’ouverture de l’application. Aucun compte à rebours.',
        'صاروخ باهت يبيّن سرعة أفضل رحلة منذ فتح التطبيق. لا يوجد وقت محدود.',
      ),
      get: ({ best }) => best,
      set: (config, best) => ({ ...config, best }),
    },
    {
      id: 'sums', type: 'number', level: true, min: 5, max: 20, visible: isRocket,
      label: text('Sums in one flight', 'Calculs par vol', 'عدد المسائل في كل رحلة'),
      get: ({ levels }, level) => levels[level].sums,
      set: (config, sums, level) => setLevel(config, level, { sums }),
    },
    {
      id: 'flights', type: 'number', level: true, min: 1, max: 5, visible: isRocket,
      label: text('Flights', 'Vols', 'عدد الرحلات'),
      get: ({ levels }, level) => levels[level].flights,
      set: (config, flights, level) => setLevel(config, level, { flights }),
    },
    {
      id: 'ten', type: 'choice', level: true, visible: isTen,
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'friends', label: text('Fill up to ten: 7 + ? = 10', 'Compléter à dix : 7 + ? = 10', 'إكمال العشرة: 7 + ? = 10') },
        { value: 'pairs', label: text('Find ten in a row: 7 + 5 + 3', 'Trouver dix dans une suite : 7 + 5 + 3', 'إيجاد العشرة في صف: 7 + 5 + 3') },
        { value: 'split', label: text('Stop at ten: 8 + 6 = 8 + 2 + 4', 'Passer par dix : 8 + 6 = 8 + 2 + 4', 'التوقف عند العشرة: 8 + 6 = 8 + 2 + 4') },
      ],
      get: ({ levels }, level) => levels[level].ten,
      set: (config, ten, level) => setLevel(config, level, { ten: ten as SumsLevel['ten'] }),
    },
    {
      id: 'story', type: 'choice', level: true, visible: isHat,
      label: text('What happens at the hat', 'Ce qui se passe au chapeau', 'ما يحدث عند القبعة'),
      options: [
        { value: 'plus', label: text('Things go in', 'Des objets y entrent', 'أشياء تدخل') },
        { value: 'minus', label: text('Some come out again', 'Certains en ressortent', 'بعضها يخرج') },
        { value: 'both', label: text('In and out', 'Entrées et sorties', 'دخول وخروج') },
      ],
      get: ({ levels }, level) => levels[level].story,
      set: (config, story, level) => setLevel(config, level, { story: story as SumsLevel['story'] }),
    },
    {
      id: 'colours', type: 'toggle', level: true, visible: isHat,
      label: text('Two kinds of things', 'Deux sortes d’objets', 'نوعان من الأشياء'),
      get: ({ levels }, level) => levels[level].colours,
      set: (config, colours, level) => setLevel(config, level, { colours }),
    },
    {
      id: 'most', type: 'number', level: true, min: 4, max: 12, visible: isHat,
      label: text('Most things in the hat', 'Nombre maximal d’objets', 'أكبر عدد من الأشياء في القبعة'),
      get: ({ levels }, level) => levels[level].most,
      set: (config, most, level) => setLevel(config, level, { most }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20, visible: (config) => !isRocket(config),
      label: text('Rounds', 'Manches', 'الجولات'),
      get: ({ levels }, level) => levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config) =>
    has(config, 'divided') && ([1, 2, 3] as const).some((level) => config.levels[level].tables.every((table) => table === 1))
      ? [{
          level: 'warning',
          message: text(
            'Dividing by 1 changes nothing. Choose another times table as well.',
            'Diviser par 1 ne change rien. Choisissez aussi une autre table.',
            'القسمة على 1 لا تغيّر شيئًا. اختاروا جدول ضرب آخر أيضًا.',
          ),
        }]
      : [],
  plan: (config, { difficulty, rules, rng, resource }) => {
    const level = forLevel(config.levels, difficulty);
    if (config.mode === 'ten') return planTen(rng, level.ten, rules.rounds ?? level.rounds);
    if (config.mode === 'hat') {
      const pictures = available(config.items, { resource }).map(({ id }) => id);
      const choices = difficulty === 1 ? 3 : 4;
      return planHat(rng, { story: level.story, hasColours: level.colours, most: level.most, choices, rounds: rules.rounds ?? level.rounds }, pictures);
    }
    const first = rng.int(0, 3);
    return Array.from({ length: rules.rounds ?? level.flights }, (_, i): RocketRound => ({
      mode: 'rocket',
      sums: makeSums(rng, limitsOf(config, level), level.sums).map((sum) => ({ ...sum, choices: choicesFor(rng, sum, BALLOONS, level.upTo) })),
      answer: level.answer,
      goal: (first + i) % 4,
      seed: rng.int(1, 2 ** 31 - 1),
    }));
  },

  suggest: ({ resources, catalog }) => {
    const things = resources.filter(isThing);
    if (things.length === 0) return { ideas: [], missing: [] };
    return {
      ideas: [
        {
          id: 'sums:hat', templateId: 'the-magic-hat', engineId: 'sums',
          title: text('In the magic hat', 'Dans le chapeau magique', 'فِي الْقُبَّعَةِ السِّحْرِيَّة'),
          reason: text('Any thing can hide in a hat.', 'N’importe quel objet peut se cacher dans un chapeau.', 'يمكن لأي شيء أن يختبئ في قبعة.'),
          config: sums.createConfig({ resources: things, catalog, preset: { mode: 'hat' } }) as unknown as Record<string, unknown>,
          score: 0.35,
        },
      ],
      missing: [],
    };
  },
  // What goes into the hat does not matter for calculating.
  retheme: (config, objectIds) => (config.mode === 'hat' && objectIds.length > 0 ? { ...config, items: objectIds.slice(0, 40) } : null),
  // A flight has ten sums, and there is help for each of them.
  help: ({ mode }) => (mode === 'rocket' ? 'tips' : 'answer'),
};
