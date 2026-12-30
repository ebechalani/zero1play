import { forLevel, type EngineLogic, type PlanContext, type Resource } from '@zero1/core';
import { LEVEL_NAMES } from '@zero1/i18n/levels.ts';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, clamp, distractors, isPicture, missingNames, nameIssues, targetsFor, text, tooFew, uniqueByName } from '../kit/pictures.ts';
import { dealPairs, shareAName } from './pairs.ts';

export const zWordsConfig = z.object({
  items: zIds(),
  /** Choose the word for a picture, choose the picture for a word, or join them all with ropes. */
  mode: z.enum(['picture-to-word', 'word-to-picture', 'connect']).default('picture-to-word'),
  levels: zLevels(
    { choices: z.number().int().min(2).max(6), rounds: z.number().int().min(1).max(20) },
    { 1: { choices: 2, rounds: 5 }, 2: { choices: 3, rounds: 6 }, 3: { choices: 4, rounds: 8 } },
  ),
});
export type WordsConfig = z.output<typeof zWordsConfig>;

export type WordsRound =
  | { mode: 'picture-to-word' | 'word-to-picture'; targetId: string; choiceIds: string[] }
  | { mode: 'connect'; pictureIds: string[]; wordIds: string[] };

/** Rounds that join pairs show more at once, so fewer are needed. */
const CONNECT_ROUNDS = { 1: 2, 2: 2, 3: 3 } as const;
/** Pairs are easier than choices, so on every level there is one more of them. More than this would be too small for a phone. */
const MOST_PAIRS = 6;
const pairsFor = (choices: number) => Math.min(MOST_PAIRS, choices + 1);

const usable = (config: WordsConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>) => uniqueByName(allNamed(available(config.items, ctx), ctx.lang), ctx.lang);

export const matchWords: EngineLogic<WordsConfig, WordsRound> = {
  id: 'match-words',
  version: '1.0.0',
  name: text('Pictures and words', 'Images et mots', 'صُوَرٌ وَكَلِمَات'),
  description: text('Match pictures with their written words.', 'Associer les images aux mots écrits.', 'طابق الصور مع كلماتها المكتوبة.'),
  schema: zWordsConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zWordsConfig.parse({ ...startingConfig('match-words', catalog, preset), items: resources.filter(isPicture).map((resource) => resource.id) }),
  instructions: ({ mode }) =>
    ({
      'picture-to-word': text('Look at the picture. Which word is it?', 'Regarde l’image. Quel est le bon mot ?', 'نَنْظُرُ إِلَى الصُّورَةِ وَنَخْتَارُ الْكَلِمَةَ الْمُنَاسِبَة.'),
      'word-to-picture': text('Read the word. Which picture is it?', 'Lis le mot. Quelle est la bonne image ?', 'نَقْرَأُ الْكَلِمَةَ وَنَخْتَارُ الصُّورَةَ الْمُنَاسِبَة.'),
      connect: text('Join each picture with its word.', 'Relie chaque image à son mot.', 'نَصِلُ كُلَّ صُورَةٍ بِكَلِمَتِهَا.'),
    })[mode],
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('The words come from the library, in the language of the activity.', "Les mots viennent de la bibliothèque, dans la langue de l'activité.", 'تأتي الكلمات من المكتبة بلغة النشاط.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('How to play', 'Façon de jouer', 'طريقة اللعب'),
      options: [
        { value: 'picture-to-word', label: text('Choose the word', 'Choisir le mot', 'اختيار الكلمة') },
        { value: 'word-to-picture', label: text('Choose the picture', "Choisir l'image", 'اختيار الصورة') },
        { value: 'connect', label: text('Join with ropes', 'Relier avec des cordes', 'الوصل بالحبال') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as WordsConfig['mode'] }),
    },
    {
      id: 'choices',
      type: 'number',
      level: true,
      label: text('Choices in each round', 'Choix par manche', 'الخيارات في كل جولة'),
      visible: (config) => config.mode !== 'connect',
      min: 2,
      max: 6,
      get: (config, level) => config.levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
    {
      id: 'pairs',
      type: 'number',
      level: true,
      label: text('Pairs in each round', 'Paires par manche', 'الأزواج في كل جولة'),
      visible: (config) => config.mode === 'connect',
      min: 3,
      max: MOST_PAIRS,
      get: (config, level) => pairsFor(config.levels[level].choices),
      set: (config, pairs, level) => setLevel(config, level, { choices: pairs - 1 }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      visible: (config) => config.mode !== 'connect',
      min: 1,
      max: 20,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config, ctx) => {
    const issues = [...tooFew(config.items, ctx, 2), ...nameIssues(config.items, ctx)];
    if (issues.some(({ level }) => level === 'error')) return issues;
    // Of several things with the same name only one can be asked for.
    const pictures = usable(config, ctx);
    issues.push(...tooFew(pictures.map(({ id }) => id), ctx, 2));
    const have = pictures.length;
    const { choices } = forLevel(config.levels, ctx.difficulty);
    const wanted = config.mode === 'connect' ? pairsFor(choices) : choices;
    if (have < 2 || have >= wanted) return issues;
    const level = LEVEL_NAMES[ctx.difficulty];
    const message =
      config.mode === 'connect'
        ? text(
            `${level.en}: there are only ${have} pictures, so this level plays with ${have} pairs instead of ${wanted}.`,
            `${level.fr} : il n’y a que ${have} images, ce niveau se joue donc avec ${have} paires au lieu de ${wanted}.`,
            `${level.ar}: عدد الصور ${have} فقط، لذلك يُلعب هذا المستوى بعدد ${have} من الأزواج بدلًا من ${wanted}.`,
          )
        : text(
            `${level.en}: there are only ${have} pictures, so each round has ${have} choices instead of ${wanted}.`,
            `${level.fr} : il n’y a que ${have} images, chaque manche a donc ${have} choix au lieu de ${wanted}.`,
            `${level.ar}: عدد الصور ${have} فقط، لذلك يكون عدد الخيارات في كل جولة ${have} بدلًا من ${wanted}.`,
          );
    return [...issues, { level: 'warning', message, slotId: 'items' }];
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const pictures = usable(config, ctx);
    if (pictures.length < 2) return [];
    const level = forLevel(config.levels, difficulty);
    const clash = (a: Resource, b: Resource) => shareAName(a, b, lang);
    if (config.mode === 'connect') {
      const pairs = Math.min(pairsFor(level.choices), pictures.length);
      const rounds = rules.rounds ?? Math.min(CONNECT_ROUNDS[difficulty], Math.ceil(pictures.length / pairs));
      return dealPairs(rng, pictures, { pairs, rounds, shuffle: rules.shuffle, clash }).map((chosen): WordsRound => {
        const pictureIds = chosen.map((picture) => picture.id);
        return { mode: 'connect', pictureIds, wordIds: mixedUp(pictureIds, (ids) => rng.shuffle(ids)) };
      });
    }
    const { mode } = config;
    const choices = clamp(level.choices, 2, pictures.length);
    return targetsFor(rng, pictures, rules.rounds ?? level.rounds, rules.shuffle).map((target) => {
      const others = pictures.filter((picture) => picture !== target);
      // Rather fewer choices than two right ones.
      const fair = others.filter((picture) => !clash(picture, target));
      const wrong = distractors(rng, target, fair.length > 0 ? fair : others, choices - 1, { lang, similar: difficulty > 1 });
      return { mode, targetId: target.id, choiceIds: rng.shuffle([target, ...wrong]).map((resource) => resource.id) };
    });
  },

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const named = allNamed(pictures, lang);
    const config = (mode: WordsConfig['mode'], items: Resource[]) => matchWords.createConfig({ resources: items, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    const reason = text('Every picture has a written name.', 'Chaque image a un nom écrit.', 'لكل صورة اسم مكتوب.');
    return {
      ideas:
        named.length >= 3
          ? [
              { id: 'match-words:picture-to-word', templateId: 'picture-to-word', engineId: 'match-words', title: text('Which word is it?', 'Quel est le bon mot ?', 'أَيُّ كَلِمَةٍ تُنَاسِبُ الصُّورَة؟'), reason, config: config('picture-to-word', named), score: 0.7 },
              { id: 'match-words:connect', templateId: 'connect-words', engineId: 'match-words', title: text('Join picture and word', 'Relie l’image et le mot', 'لِنَصِلِ الصُّورَةَ بِالْكَلِمَة'), reason, config: config('connect', named), score: 0.55 },
            ]
          : [],
      missing: missingNames(pictures, text('Pictures and words', 'Images et mots', 'صور وكلمات')),
    };
  },
};

/** A new order in which not everything lies opposite its partner already. */
function mixedUp(ids: string[], shuffle: (ids: string[]) => string[]): string[] {
  for (let attempt = 0; attempt < 8; attempt++) {
    const mixed = shuffle(ids);
    if (mixed.some((id, index) => id !== ids[index])) return mixed;
  }
  return [...ids].reverse();
}
