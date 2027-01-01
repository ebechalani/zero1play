import { forLevel, type Difficulty, type EngineLogic, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, isPicture, missingNames, nameIssues, targetsFor, text, tooFew } from '../kit/pictures.ts';
import { RELATIONS, type PlaceId, type Relation, type World } from './places.ts';
import { choicesFor, errandsFor, handsFor, settingFor, tasksFor, type HandTask, type Memory } from './plan.ts';

const MODES = ['name', 'put', 'hands'] as const;
const EASY: Relation[] = ['in', 'on', 'under'];

export const zWhereConfig = z.object({
  /** Say where something is, put it somewhere, or tell left from right. */
  mode: z.enum(MODES).default('name'),
  /** Who hides, and what is tidied up. */
  items: zIds(),
  levels: zLevels(
    {
      places: z.array(z.enum(RELATIONS)).max(RELATIONS.length).transform((places) => [...new Set(places)]),
      /** Also "on the table, on the robot's left". */
      two: z.boolean(),
      choices: z.number().int().min(2).max(4),
      /** How many things find their place in one round. */
      things: z.number().int().min(1).max(4),
      /** Small pictures beside the words. */
      pictures: z.boolean(),
      /** How far hands are turned at most, in degrees. */
      turn: z.number().int().min(0).max(180),
      palms: z.boolean(),
      people: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { places: EASY, two: false, choices: 3, things: 2, pictures: true, turn: 20, palms: false, people: false, rounds: 5 },
      2: { places: [...EASY, 'behind', 'front', 'beside', 'between'], two: false, choices: 4, things: 3, pictures: true, turn: 90, palms: true, people: true, rounds: 6 },
      3: { places: [...RELATIONS], two: true, choices: 4, things: 3, pictures: false, turn: 180, palms: true, people: true, rounds: 8 },
    },
  ),
});
export type WhereConfig = z.output<typeof zWhereConfig>;
type Level = WhereConfig['levels'][Difficulty];

export interface NameRound {
  mode: 'name';
  world: World;
  thingId: string;
  answer: PlaceId;
  choices: PlaceId[];
  pictures: boolean;
}
export interface PutRound {
  mode: 'put';
  world: World;
  errands: { thingId: string; place: PlaceId }[];
  pictures: boolean;
}
export interface HandsRound extends HandTask {
  mode: 'hands';
  /** The answers show a left and a right hand, to compare. */
  pictures: boolean;
}
export type WhereRound = NameRound | PutRound | HandsRound;

/** Backgrounds, sounds and films cannot sit on a chair. */
const canHide = (resource: Resource) => isPicture(resource);
const RELATION_NAMES: Record<Relation, ReturnType<typeof text>> = {
  in: text('In', 'Dans', 'في'),
  on: text('On', 'Sur', 'على'),
  under: text('Under', 'Sous', 'تحت'),
  behind: text('Behind', 'Derrière', 'خلف'),
  front: text('In front of', 'Devant', 'أمام'),
  beside: text('Beside', 'À côté de', 'بجانب'),
  between: text('Between', 'Entre', 'بين'),
  left: text('On somebody’s left', 'À la gauche de quelqu’un', 'عن يسار أحد'),
  right: text('On somebody’s right', 'À la droite de quelqu’un', 'عن يمين أحد'),
};

const isAbout = (...modes: WhereConfig['mode'][]) => (config: WhereConfig) => modes.includes(config.mode);
/** Reads and writes one value of a level. */
const inLevel = <Key extends keyof Level>(key: Key) => ({
  level: true as const,
  get: (config: WhereConfig, level: Difficulty) => config.levels[level][key],
  set: (config: WhereConfig, value: Level[Key], level: Difficulty) => setLevel(config, level, { [key]: value } as Partial<Level>),
});

export const where: EngineLogic<WhereConfig, WhereRound> = {
  id: 'where',
  version: '1.0.0',
  name: text('Where is it?', 'Où est-ce ?', 'أَيْنَ الْأَشْيَاء؟'),
  description: text(
    'Say where something is, put things in their place, and tell left from right.',
    'Dire où se trouve une chose, mettre les objets à leur place et distinguer la gauche de la droite.',
    'تحديد مكان الأشياء، ووضع كل شيء في مكانه، والتمييز بين اليسار واليمين.',
  ),
  schema: zWhereConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zWhereConfig.parse({ ...startingConfig('where', catalog, preset), items: resources.filter(canHide).map(({ id }) => id) }),
  instructions: ({ mode }, _difficulty, round) =>
    ({
      name: text('Look closely. Where is it?', 'Regarde bien. C’est où ?', 'لِنَنْظُرْ جَيِّدًا. أَيْنَ الْمَكَان؟'),
      put: text('Put everything in its place.', 'Mets chaque chose à sa place.', 'نَضَعُ كُلَّ شَيْءٍ فِي مَكَانِه.'),
      hands:
        round?.mode === 'hands' && round.who !== 'hand'
          ? text('Which hand is up: left or right?', 'Quelle main est levée : la gauche ou la droite ?', 'أَيُّ يَدٍ مَرْفُوعَة: الْيُسْرَى أَمِ الْيُمْنَى؟')
          : text('Is it a left hand or a right hand?', 'C’est une main gauche ou une main droite ?', 'هَلْ هٰذِهِ يَدٌ يُسْرَى أَمْ يَدٌ يُمْنَى؟'),
    })[mode],
  resourceIds: (config) => (config.mode === 'hands' ? [] : config.items),

  slots: [
    {
      id: 'items',
      label: text('Things and animals', 'Objets et animaux', 'الأشياء والحيوانات'),
      help: text('They hide in the picture or are put in their place. Left and right hands need none.', 'Ils se cachent dans l’image ou sont rangés à leur place. Le jeu des mains n’en a pas besoin.', 'تختبئ في الصورة أو توضع في مكانها. لعبة اليدين لا تحتاج إليها.'),
      kinds: ['object', 'animal', 'character', 'shape'],
      min: 0,
      max: 40,
      needs: ({ mode }) => (mode === 'hands' ? null : 1),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'name', label: text('Say where it is', 'Dire où c’est', 'تحديد المكان') },
        { value: 'put', label: text('Put it there', 'Mettre à la bonne place', 'وضع الشيء في مكانه') },
        { value: 'hands', label: text('Left or right hand', 'Main gauche ou main droite', 'اليد اليسرى أو اليمنى') },
      ],
      get: ({ mode }) => mode,
      set: (config, mode) => ({ ...config, mode: mode as WhereConfig['mode'] }),
    },
    {
      id: 'places', type: 'multi', ...inLevel('places'),
      label: text('Words to practise', 'Mots à travailler', 'الكلمات المطلوبة'),
      options: RELATIONS.map((value) => ({ value, label: RELATION_NAMES[value] })),
      visible: isAbout('name', 'put'),
      set: (config, places, level) => setLevel(config, level, { places: places as Relation[] }),
    },
    {
      id: 'two', type: 'toggle', ...inLevel('two'),
      label: text('Two conditions at once', 'Deux conditions à la fois', 'شرطان معًا'),
      help: text('For example: on the table, on the robot’s left.', 'Par exemple : sur la table, à la gauche du robot.', 'مثلًا: على الطاولة، عن يسار الروبوت.'),
      visible: isAbout('name', 'put'),
    },
    {
      id: 'choices', type: 'number', min: 2, max: 4, ...inLevel('choices'),
      label: text('Answers to choose from', 'Réponses proposées', 'عدد الإجابات المعروضة'),
      visible: isAbout('name'),
    },
    {
      id: 'things', type: 'number', min: 1, max: 4, ...inLevel('things'),
      label: text('Things in one round', 'Objets par manche', 'عدد الأشياء في كل جولة'),
      visible: isAbout('put'),
    },
    {
      id: 'turn', type: 'number', min: 0, max: 180, step: 15, ...inLevel('turn'),
      label: text('How far hands are turned (degrees)', 'Rotation des mains (en degrés)', 'مدى دوران اليدين (بالدرجات)'),
      visible: isAbout('hands'),
    },
    {
      id: 'palms', type: 'toggle', ...inLevel('palms'),
      label: text('Also show palms', 'Montrer aussi les paumes', 'إظهار باطن اليد أيضًا'),
      visible: isAbout('hands'),
    },
    {
      id: 'people', type: 'toggle', ...inLevel('people'),
      label: text('Also show a robot, a child and a bear', 'Montrer aussi un robot, un enfant et un ours', 'إظهار روبوت وطفل ودب أيضًا'),
      visible: isAbout('hands'),
    },
    {
      id: 'pictures', type: 'toggle', ...inLevel('pictures'),
      label: text('Small pictures beside the words', 'Petites images à côté des mots', 'صور صغيرة بجانب الكلمات'),
      help: text('For children who cannot read yet. Without them, the first hint shows them.', 'Pour les enfants qui ne lisent pas encore. Sinon, le premier indice les affiche.', 'للأطفال الذين لا يقرؤون بعد. من دونها تظهر مع التلميح الأول.'),
    },
    {
      id: 'rounds', type: 'number', min: 1, max: 20, ...inLevel('rounds'),
      label: text('Rounds', 'Manches', 'الجولات'),
    },
  ],

  validate: (config, ctx) => {
    if (config.mode === 'hands') return [];
    const { places, two } = forLevel(config.levels, ctx.difficulty);
    return [
      ...tooFew(config.items, ctx, 1),
      ...nameIssues(config.items, ctx),
      ...(places.length === 0 && !two ? [{ level: 'error' as const, message: text('Choose at least one word to practise.', 'Choisissez au moins un mot à travailler.', 'اختر كلمة واحدة على الأقل.') }] : []),
    ];
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const level = forLevel(config.levels, difficulty);
    const { pictures } = level;
    const count = rules.rounds ?? level.rounds;
    if (config.mode === 'hands') return handsFor(rng, level, count, difficulty).map((task) => ({ mode: 'hands', ...task, pictures }));

    const things = allNamed(available(config.items, ctx), lang).map(({ id }) => id);
    if (things.length === 0) return [];
    const queue = targetsFor(rng, things, count * level.things + 2 * things.length, rules.shuffle);
    const memory: Memory = [];
    /** Whoever comes next, but not a chair beside a chair, nor a bear beside a bear, and nobody twice in one round. */
    const next = ({ marks, person }: World, others: readonly string[]) => {
      const standing: string[] = [...marks, ...(person ? [person.id] : [])];
      const isNew = (id: string) => !others.includes(id);
      const fits = queue.findIndex((id) => isNew(id) && !standing.some((one) => id === one || id.endsWith(`-${one}`)));
      return queue.splice(fits < 0 ? queue.findIndex(isNew) : fits, 1)[0];
    };
    return tasksFor(rng, level, count).map((task, i): WhereRound => {
      const progress = count === 1 ? 1 : i / (count - 1);
      const setting = settingFor(rng, task, progress, config.mode === 'put' ? 3 : level.choices, level, memory);
      const { world, answer } = setting;
      if (config.mode === 'name') return { mode: 'name', world, thingId: next(world, []), answer, choices: choicesFor(rng, setting, level.choices, level), pictures };
      const wanted = Math.min(things.length, progress === 0 ? Math.max(1, level.things - 1) : level.things);
      const errands: PutRound['errands'] = [];
      for (const place of errandsFor(rng, setting, wanted, level)) errands.push({ place, thingId: next(world, errands.map(({ thingId }) => thingId)) });
      return { mode: 'put', world, errands, pictures };
    });
  },

  suggest: ({ resources, catalog, lang }) => {
    const named = allNamed(resources.filter(({ kind }) => ['object', 'animal', 'character'].includes(kind)), lang);
    const config = (mode: WhereConfig['mode']) => where.createConfig({ resources: named, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    return {
      ideas:
        named.length === 0
          ? []
          : [
              {
                id: 'where:name', templateId: 'where-is-it', engineId: 'where',
                title: text('Where is it hiding?', 'Où est la cachette ?', 'أَيْنَ الْمَخْبَأ؟'),
                reason: text('They can hide in, on and under things.', 'On peut les cacher dans, sur ou sous quelque chose.', 'يمكن إخفاؤها في الأشياء وفوقها وتحتها.'),
                config: config('name'), score: 0.5,
              },
              {
                id: 'where:put', templateId: 'put-it-there', engineId: 'where',
                title: text('Everything in its place', 'Chaque chose à sa place', 'كُلُّ شَيْءٍ فِي مَكَانِه'),
                reason: text('They can be put in many places.', 'On peut les ranger à plusieurs endroits.', 'يمكن وضعها في أماكن كثيرة.'),
                config: config('put'), score: 0.45,
              },
            ],
      missing: missingNames(resources.filter(canHide), text('Where is it?', 'Où est-ce ?', 'أين الأشياء؟')),
    };
  },
  // Who hides is only decoration. The hands stay as they are.
  retheme: (config, objectIds) => (config.mode === 'hands' || objectIds.length === 0 ? null : { ...config, items: objectIds }),
  /** Putting something down needs a table, not paper. */
  printable: ({ mode }) => mode !== 'put',
};
