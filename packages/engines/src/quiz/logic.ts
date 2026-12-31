import { type ConfigIssue, type EngineLogic, type LocalizedText, type PlanContext } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, isPicture, missingNames, text, tooFew } from '../kit/pictures.ts';
import { CLASSES } from './classes.ts';
import { OWN, problemsIn } from './lines.ts';
import { ownOf, PACES, plan, TOPICS, wordsFor, type Pace, type QuizRound } from './plan.ts';
import { settings } from './settings.ts';

export type { QuizRound } from './plan.ts';

/** Fewer names are not enough for a list and for a question about a word that was not in it. */
const WORDS = 6;
const zOwn = z.array(z.string().trim().max(OWN.letters)).max(OWN.questions).default([]);

export const zQuizConfig = z.object({
  mode: z.enum(['own', 'world', 'grammar', 'spot']).default('world'),
  /** Questions of a teacher, as they were written: "question = right / wrong / wrong". */
  own: z.preprocess((value) => value ?? {}, z.object({ en: zOwn, fr: zOwn, ar: zOwn })),
  /** Empty lists mean: all topics, and the classes that belong to the level. */
  topics: z.array(z.enum(TOPICS)).max(20).default([]),
  classes: z.array(z.enum(CLASSES)).max(20).default([]),
  aloud: z.boolean().default(true),
  /** The names of these pictures are the words that appear for a moment. */
  items: zIds(120),
  direction: z.enum(['line', 'column']).default('line'),
  levels: zLevels(
    {
      rounds: z.number().int().min(1).max(40),
      answers: z.number().int().min(2).max(OWN.answers),
      count: z.number().int().min(3).max(12),
      asks: z.number().int().min(1).max(4),
      pace: z.enum(Object.keys(PACES) as [Pace, ...Pace[]]),
    },
    {
      1: { rounds: 5, answers: 3, count: 4, asks: 2, pace: 'slow' },
      2: { rounds: 6, answers: 4, count: 7, asks: 2, pace: 'quick' },
      3: { rounds: 8, answers: 6, count: 10, asks: 3, pace: 'fast' },
    },
  ),
});
export type QuizConfig = z.output<typeof zQuizConfig>;

const ANSWER = text('Listen to the question and touch the right answer.', 'Écoute la question et touche la bonne réponse.', 'نَسْتَمِعُ إِلَى السُّؤَالِ، ثُمَّ نَلْمِسُ الْجَوَابَ الصَّحِيح.');
const INSTRUCTIONS: Record<QuizConfig['mode'], LocalizedText> = {
  own: ANSWER,
  world: ANSWER,
  grammar: text('Find the right words and touch them.', 'Trouve les bons mots et touche-les.', 'نَبْحَثُ عَنِ الْكَلِمَاتِ الصَّحِيحَةِ وَنَلْمِسُهَا.'),
  spot: text('Read the words quickly. Which ones did you see?', 'Lis vite les mots. Lesquels as-tu vus ?', 'نَقْرَأُ الْكَلِمَاتِ بِسُرْعَةٍ. مَاذَا رَأَيْنَا؟'),
};

const EMPTY = text(
  'Write your first question, for example: What is the capital of Lebanon? = Beirut / Paris / Cairo',
  'Écrivez votre première question, par exemple : Quelle est la capitale du Liban ? = Beyrouth / Paris / Le Caire',
  'اكتب سؤالك الأول، مثلًا: ما عاصمة لبنان؟ = بيروت / باريس / القاهرة',
);
const ELSEWHERE = {
  en: text('There are no questions in English yet. Children see those in another language.', 'Il n’y a pas encore de questions en anglais. Les enfants voient celles d’une autre langue.', 'لا أسئلة بالإنكليزية بعد. يرى الأطفال أسئلة لغة أخرى.'),
  fr: text('There are no questions in French yet. Children see those in another language.', 'Il n’y a pas encore de questions en français. Les enfants voient celles d’une autre langue.', 'لا أسئلة بالفرنسية بعد. يرى الأطفال أسئلة لغة أخرى.'),
  ar: text('There are no questions in Arabic yet. Children see those in another language.', 'Il n’y a pas encore de questions en arabe. Les enfants voient celles d’une autre langue.', 'لا أسئلة بالعربية بعد. يرى الأطفال أسئلة لغة أخرى.'),
};
const FEW_WORDS = text(`This game needs at least ${WORDS} pictures with short names.`, `Ce jeu demande au moins ${WORDS} images dont le nom est court.`, `تحتاج هذه اللعبة إلى ${WORDS} صور على الأقل لها أسماء قصيرة.`);

function validate(config: QuizConfig, ctx: PlanContext): ConfigIssue[] {
  if (config.mode === 'own') {
    const { lang, questions } = ownOf(config, ctx.lang);
    const broken = problemsIn(config.own[ctx.lang]).map((message): ConfigIssue => ({ level: 'warning', message }));
    if (questions.length === 0) return [...broken, { level: 'error', message: EMPTY }];
    return lang === ctx.lang ? broken : [...broken, { level: 'warning', message: ELSEWHERE[ctx.lang] }];
  }
  if (config.mode !== 'spot') return [];
  const few = tooFew(config.items, ctx, WORDS);
  return few.length > 0 || wordsFor(config, ctx).length >= WORDS ? few : [{ level: 'error', slotId: 'items', message: FEW_WORDS }];
}

export const quiz: EngineLogic<QuizConfig, QuizRound> = {
  id: 'quiz',
  version: '1.0.0',
  name: text('Question time', 'À toi de répondre', 'سُؤَالٌ وَجَوَاب'),
  description: text(
    'Children answer questions: your own ones, ready-made ones about the world, about word classes, or about words they saw for a moment.',
    'Les enfants répondent à des questions : les vôtres, des questions toutes prêtes sur le monde, sur les classes de mots ou sur des mots vus un instant.',
    'يجيب الأطفال عن أسئلة: أسئلتك الخاصة، أو أسئلة جاهزة عن العالم، أو عن أقسام الكلام، أو عن كلمات رأوها لحظة.',
  ),
  schema: zQuizConfig,

  createConfig: ({ resources, catalog, preset }) => zQuizConfig.parse({ ...startingConfig('quiz', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: ({ mode }) => INSTRUCTIONS[mode],
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Words from pictures', 'Mots tirés d’images', 'كلمات من الصور'),
      help: text('Only for “Did you see it?”: the names of these pictures are the words to read.', 'Seulement pour « L’as-tu vu ? » : les noms de ces images sont les mots à lire.', 'فقط للعبة "هل رأيناها؟": أسماء هذه الصور هي الكلمات التي تُقرأ.'),
      kinds: ['object', 'animal'],
      min: 0,
      max: 120,
      needs: ({ mode }) => (mode === 'spot' ? WORDS : null),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings,
  validate,
  plan,
  // A list of words that somebody has seen and that lie on a table for good is another game.
  printable: ({ mode }) => mode !== 'spot',

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const missing = missingNames(pictures, text('Did you see it?', 'L’as-tu vu ?', 'هل رأيناها؟'));
    const words = allNamed(pictures, lang);
    if (words.length < WORDS) return { ideas: [], missing };
    return {
      ideas: [
        {
          id: 'quiz:spot', templateId: 'did-you-see-it', engineId: 'quiz',
          title: text('Did you see it?', 'L’as-tu vu ?', 'هَلْ رَأَيْنَاهَا؟'),
          reason: text('The names are words to read at a glance.', 'Les noms sont des mots à lire en un clin d’œil.', 'الأسماء كلمات تُقرأ بلمحة.'),
          config: quiz.createConfig({ resources: words, catalog, preset: { mode: 'spot' } }) as unknown as Record<string, unknown>,
          score: 0.45,
        },
      ],
      missing,
    };
  },
};
