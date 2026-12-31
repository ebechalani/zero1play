import { forLevel, type Difficulty, type EngineLogic, type Lang, type PlanContext, type Resource, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, isPicture, missingNames, nameIssues, text, tooFew, uniqueByName } from '../kit/pictures.ts';
import { aboutMusic, aboutNames, aboutPictures, aboutPlanets, drawAsks, factsToTell, nameIn, similarTo, type Ask } from './asks.ts';
import { COLOUR_IDS, INSTRUMENT_IDS, PLANETS, SKY, TOPICS, type Topic } from './pools.ts';

const zDiscoverConfig = z.object({
  topic: z.enum(TOPICS).default('pictures'),
  items: zIds(60),
  /** Words in a second language stand in the picture dictionary as well. */
  second: z.enum(['none', 'en', 'fr', 'ar']).default('none'),
  levels: zLevels(
    {
      /** The visit is one round, and every question is one. */
      rounds: z.number().int().min(1).max(20),
      things: z.number().int().min(3).max(12),
      choices: z.number().int().min(2).max(6),
      answers: z.enum(['pictures', 'both', 'words']),
    },
    {
      1: { rounds: 5, things: 5, choices: 3, answers: 'pictures' },
      2: { rounds: 6, things: 8, choices: 4, answers: 'pictures' },
      3: { rounds: 7, things: 12, choices: 6, answers: 'words' },
    },
  ),
});
export type DiscoverConfig = z.output<typeof zDiscoverConfig>;

export interface LookRound {
  kind: 'look';
  topic: Topic;
  things: string[];
  /** Which facts of the library the cards tell. */
  tells: string[];
}
export interface AskRound extends Ask {
  kind: 'ask';
  topic: Topic;
}
/** Planets in the order in which they stand, beginning at the Sun, and as they lie on the table. */
export interface OrderRound {
  kind: 'order';
  topic: Topic;
  things: string[];
  tray: string[];
}
/** Plain data only. */
export type DiscoverRound = LookRound | AskRound | OrderRound;

/** A game with fewer pictures would be over before it began. */
const FEWEST = 4;
const usesPictures = (topic: Topic) => topic === 'pictures' || topic === 'words';
/** So many facts of the library are told about each picture. */
const FACTS: Record<Difficulty, number> = { 1: 2, 2: 3, 3: 3 };
const PLANETS_TO_ORDER: Record<Difficulty, number> = { 1: 3, 2: 5, 3: 8 };

/** The second language, when it is not the one the child plays in. */
export const secondOf = ({ second }: Pick<DiscoverConfig, 'second'>, lang: Lang): Lang | null => (second === 'none' || second === lang ? null : second);

/** The well known ones for beginners, and a different choice every time. */
function draw(ids: readonly string[], count: number, { rng, rules }: PlanContext): string[] {
  const near = ids.slice(0, Math.max(count, Math.min(ids.length, Math.ceil(count * 1.4))));
  return rules.shuffle ? rng.sample(near, count) : near.slice(0, count);
}

/** Either all planets are there or only famous ones: a hole in the row would teach something wrong. */
const skyFor = (count: number) => SKY.slice(0, count < 8 ? count : count < 10 ? 9 : 11);

function plan(config: DiscoverConfig, ctx: PlanContext): DiscoverRound[] {
  const { rng, rules, difficulty, lang } = ctx;
  const { topic } = config;
  const level = forLevel(config.levels, difficulty);
  const count = (rules.rounds ?? level.rounds) - 1;
  const wishes = { count, choices: level.choices, answers: level.answers };
  const ask = (asks: Ask[]): AskRound[] => asks.map((one) => ({ kind: 'ask', topic, ...one }));

  if (topic === 'planets') {
    const things = [...skyFor(level.things)];
    const row = PLANETS.filter((id) => things.includes(id));
    const [from, size] = [row.length > PLANETS_TO_ORDER[difficulty] ? rng.int(0, row.length - PLANETS_TO_ORDER[difficulty]) : 0, PLANETS_TO_ORDER[difficulty]];
    const ordered = row.slice(from, from + size);
    const order: OrderRound[] = count >= 2 && ordered.length >= 3 ? [{ kind: 'order', topic, things: [...ordered], tray: mixed(rng.shuffle(ordered), ordered) }] : [];
    return [{ kind: 'look', topic, things, tells: [] }, ...ask(drawAsks(rng, aboutPlanets(things), { ...wishes, count: count - order.length })), ...order];
  }
  if (topic === 'music' || topic === 'colours') {
    const things = draw(topic === 'music' ? INSTRUMENT_IDS : COLOUR_IDS, level.things, ctx);
    return [{ kind: 'look', topic, things, tells: [] }, ...ask(drawAsks(rng, topic === 'music' ? aboutMusic(things) : aboutNames(things), wishes))];
  }
  const pictures = uniqueByName(allNamed(available(config.items, ctx), lang), lang);
  const things = rules.shuffle ? rng.sample(pictures, level.things) : pictures.slice(0, level.things);
  if (things.length < 2) return [];
  const tells = topic === 'pictures' ? factsToTell(things, FACTS[difficulty]) : [];
  const second = secondOf(config, lang);
  const ids = things.map(({ id }) => id);
  const candidates = topic === 'pictures' ? aboutPictures(things, tells) : aboutNames(ids, (id) => (second ? nameIn(ctx.resource(id), second) : ''));
  const near = difficulty === 3 && topic === 'words' ? similarTo(rng, things, lang) : undefined;
  return [{ kind: 'look', topic, things: ids, tells }, ...ask(drawAsks(rng, candidates, wishes, near))];
}

/** Never in the right order from the beginning. */
const mixed = (tray: string[], ordered: readonly string[]) => (tray.every((id, i) => id === ordered[i]) ? [...tray.slice(1), tray[0]] : tray);

const settings: SettingSpec<DiscoverConfig>[] = [
  {
    id: 'topic', type: 'choice',
    label: text('What there is to discover', 'Ce que l’on découvre', 'ما الذي نكتشفه'),
    options: [
      { value: 'pictures', label: text('Your pictures', 'Vos images', 'صورك') },
      { value: 'words', label: text('A picture dictionary', 'Un imagier', 'قاموس مصور') },
      { value: 'planets', label: text('The solar system', 'Le système solaire', 'المجموعة الشمسية') },
      { value: 'music', label: text('Music of the world', 'Les musiques du monde', 'موسيقى العالم') },
      { value: 'colours', label: text('Rare colours', 'Des couleurs rares', 'ألوان نادرة') },
    ],
    get: (config) => config.topic,
    set: (config, topic) => ({ ...config, topic: topic as Topic }),
  },
  {
    id: 'second', type: 'choice',
    label: text('Second language', 'Deuxième langue', 'لغة ثانية'),
    help: text('Children also read and hear every word in this language.', 'Les enfants lisent et entendent aussi chaque mot dans cette langue.', 'يقرأ الأطفال كل كلمة ويسمعونها بهذه اللغة أيضًا.'),
    options: [
      { value: 'none', label: text('None', 'Aucune', 'بلا') },
      { value: 'en', label: text('English', 'Anglais', 'الإنكليزية') },
      { value: 'fr', label: text('French', 'Français', 'الفرنسية') },
      { value: 'ar', label: text('Arabic', 'Arabe', 'العربية') },
    ],
    visible: ({ topic }) => topic === 'words',
    get: (config) => config.second,
    set: (config, second) => ({ ...config, second: second as DiscoverConfig['second'] }),
  },
  {
    id: 'things', type: 'number', level: true, min: 3, max: 12,
    label: text('Things to visit', 'Choses à découvrir', 'عدد الأشياء'),
    get: (config, level) => config.levels[level].things,
    set: (config, things, level) => setLevel(config, level, { things }),
  },
  {
    id: 'choices', type: 'number', level: true, min: 2, max: 6,
    label: text('Answers to choose from', 'Réponses proposées', 'عدد الإجابات المعروضة'),
    get: (config, level) => config.levels[level].choices,
    set: (config, choices, level) => setLevel(config, level, { choices }),
  },
  {
    id: 'answers', type: 'choice', level: true,
    label: text('Answers are', 'Les réponses sont', 'الإجابات'),
    options: [
      { value: 'pictures', label: text('Pictures', 'Des images', 'صور') },
      { value: 'both', label: text('Pictures and words', 'Des images et des mots', 'صور وكلمات') },
      { value: 'words', label: text('Written words', 'Des mots écrits', 'كلمات مكتوبة') },
    ],
    get: (config, level) => config.levels[level].answers,
    set: (config, answers, level) => setLevel(config, level, { answers: answers as 'both' }),
  },
];

/** The friend repeats it during the questions, so it speaks of both halves. */
const INSTRUCTIONS: Record<Topic, ReturnType<typeof text>> = {
  pictures: text('Touch, look and listen, then answer.', 'Touche, écoute, puis réponds !', 'نَلْمِسُ وَنَسْمَعُ، ثُمَّ نُجِيبُ.'),
  planets: text('Visit the planets, then answer.', 'Visite les planètes, puis réponds !', 'نَزُورُ الْكَوَاكِبَ، ثُمَّ نُجِيبُ.'),
  music: text('Listen to the instruments, then answer.', 'Écoute les instruments, puis réponds !', 'نَسْمَعُ الْآلَاتِ، ثُمَّ نُجِيبُ.'),
  colours: text('Paint the fence, then answer.', 'Peins la clôture, puis réponds !', 'نَدْهَنُ السِّيَاجَ، ثُمَّ نُجِيبُ.'),
  words: text('Turn the pages, then answer.', 'Tourne les pages, puis réponds !', 'نُقَلِّبُ الصَّفَحَاتِ، ثُمَّ نُجِيبُ.'),
};

export const discover: EngineLogic<DiscoverConfig, DiscoverRound> = {
  id: 'discover',
  version: '1.0.0',
  name: text('Look and listen', 'Regarde et écoute', 'لِنَنْظُرْ وَنَسْمَعْ'),
  description: text(
    'Children visit pictures, planets, instruments or colours, hear something about each of them, and then answer a few questions.',
    'Les enfants visitent des images, des planètes, des instruments ou des couleurs, écoutent ce qu’il y a à savoir, puis répondent à quelques questions.',
    'يزور الأطفال صورًا أو كواكب أو آلات موسيقية أو ألوانًا، ويسمعون شيئًا عن كل منها، ثم يجيبون عن بضعة أسئلة.',
  ),
  schema: zDiscoverConfig,

  createConfig: ({ resources, catalog, preset }) => {
    const config = startingConfig('discover', catalog, preset);
    const ids = resources.filter(isPicture).map(({ id }) => id);
    return zDiscoverConfig.parse({ ...config, items: usesPictures((config.topic as Topic) ?? 'pictures') ? ids.slice(0, 60) : [] });
  },
  instructions: ({ topic }) => INSTRUCTIONS[topic],
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('For your own pictures and for the picture dictionary: at least four.', 'Pour vos propres images et pour l’imagier : au moins quatre.', 'لصورك الخاصة وللقاموس المصور: أربع صور على الأقل.'),
      kinds: ['object', 'animal', 'shape', 'number', 'letter'],
      min: 0,
      max: 60,
      // The planets, instruments and colours are there already, and nobody should have to choose pictures for them.
      needs: ({ topic }) => (usesPictures(topic) ? FEWEST : null),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings,

  validate: ({ topic, items }, ctx) => (usesPictures(topic) ? [...tooFew(items, ctx, FEWEST), ...nameIssues(items, ctx)] : []),
  plan,
  printable: ({ topic }) => topic === 'words' || topic === 'planets',

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const named = allNamed(pictures, lang);
    if (named.length < FEWEST) return { ideas: [], missing: [] };
    const make = (preset: Record<string, unknown>) => discover.createConfig({ resources: named, catalog, preset });
    return {
      ideas: [
        ...(factsToTell(named as Resource[], 1).length > 0
          ? [{
              id: 'discover:pictures', templateId: 'look-and-listen', engineId: 'discover' as const,
              title: text('Look, listen, find out', 'Regarde, écoute, découvre', 'لِنَنْظُرْ وَنَسْمَعْ وَنَكْتَشِفْ'),
              reason: text('The library knows facts about these pictures.', 'La bibliothèque connaît des faits sur ces images.', 'تعرف المكتبة معلومات عن هذه الصور.'),
              config: make({ topic: 'pictures' }),
              score: 0.62,
            }]
          : []),
        {
          id: 'discover:words', templateId: 'picture-dictionary', engineId: 'discover',
          title: text('My picture dictionary', 'Mon imagier', 'قَامُوسِي الْمُصَوَّر'),
          reason: text('Every picture has a name.', 'Chaque image a un nom.', 'لكل صورة اسم.'),
          config: make({ topic: 'words' }),
          score: 0.5,
        },
      ],
      missing: missingNames(pictures, text('A picture dictionary', 'Un imagier', 'قاموس مصور')),
    };
  },
};
