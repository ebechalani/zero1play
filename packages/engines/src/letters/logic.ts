import { type ConfigIssue, type EngineLogic, type Lang, type Resource, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, clamp, isPicture, missingNames, nameIssues, text, tooFew } from '../kit/pictures.ts';
import { entriesIn, isGood, planRounds, questionsFor } from './plan.ts';
import { wordOf } from './words.ts';

export const LETTERS_MODES = ['missing', 'guess', 'in-word', 'build'] as const;
export type LettersMode = (typeof LETTERS_MODES)[number];

const zLettersConfig = z.object({
  mode: z.enum(LETTERS_MODES).default('missing'),
  items: zIds(),
  /** Letters that a teacher wants to practise with the balloons. Empty: the game chooses. */
  wanted: z.array(z.string().max(4)).max(12).default([]),
  levels: zLevels(
    {
      /** Letters of a word. A wish: when no picture has such a name, the closest ones are taken. */
      shortest: z.number().int().min(2).max(12),
      longest: z.number().int().min(3).max(16),
      gaps: z.number().int().min(1).max(4),
      choices: z.number().int().min(2).max(6),
      /** The whole keyboard instead of a few letters. */
      keyboard: z.boolean(),
      /** What is known about a hidden word. */
      help: z.enum(['picture', 'kind', 'none']),
      balloons: z.number().int().min(3).max(8),
      ask: z.enum(['first', 'anywhere', 'sound']),
      /** Letters of a word that is built, one less at least. */
      pieces: z.number().int().min(3).max(10),
      /** The letters can be seen faintly in their places. */
      outline: z.boolean(),
      /** Letters that belong to no place. */
      extra: z.number().int().min(0).max(2),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { shortest: 3, longest: 5, gaps: 1, choices: 3, keyboard: false, help: 'picture', balloons: 4, ask: 'first', pieces: 4, outline: true, extra: 0, rounds: 5 },
      2: { shortest: 4, longest: 7, gaps: 2, choices: 5, keyboard: false, help: 'kind', balloons: 5, ask: 'anywhere', pieces: 6, outline: false, extra: 0, rounds: 5 },
      3: { shortest: 6, longest: 12, gaps: 3, choices: 6, keyboard: true, help: 'none', balloons: 6, ask: 'sound', pieces: 8, outline: false, extra: 1, rounds: 5 },
    },
  ),
});
export type LettersConfig = z.output<typeof zLettersConfig>;
export type LettersLevel = LettersConfig['levels'][1];

/** `word` is the name of the picture with its vowel marks. Gaps count its letters. `choices` is null for the whole keyboard. */
export interface MissingRound { mode: 'missing'; resourceId: string; word: string; gaps: number[]; choices: string[] | null }
export interface GuessRound { mode: 'guess'; resourceId: string; word: string; help: LettersLevel['help'] }
export interface BuildRound { mode: 'build'; resourceId: string; word: string; tray: string[]; isOutlined: boolean }
/** `at` are the places of the letter in the word. Empty: it is not in this word. */
export interface Balloon { id: string; word: string; at: number[] }
export interface BalloonsRound { mode: 'in-word'; sign: string; ask: LettersLevel['ask']; balloons: Balloon[] }
export type LettersRound = MissingRound | GuessRound | BuildRound | BalloonsRound;

type Setting = SettingSpec<LettersConfig>;
const isIn = (...modes: LettersMode[]) => ({ mode }: LettersConfig) => modes.includes(mode);
const amount = (id: 'longest' | 'gaps' | 'choices' | 'balloons' | 'pieces' | 'extra' | 'rounds', min: number, max: number, label: Setting['label'], visible?: Setting['visible']): Setting => ({
  id, type: 'number', level: true, label, visible, min, max,
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value }),
});
const toggle = (id: 'keyboard' | 'outline', label: Setting['label'], visible: Setting['visible']): Setting => ({
  id, type: 'toggle', level: true, label, visible,
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value }),
});

const MODE_NAMES: Record<LettersMode, ReturnType<typeof text>> = {
  missing: text('Find the missing letters', 'Trouver les lettres qui manquent', 'إيجاد الحروف الناقصة'),
  guess: text('Guess a hidden word', 'Deviner un mot caché', 'حزر كلمة مخفية'),
  'in-word': text('Find a letter in words', 'Trouver une lettre dans des mots', 'إيجاد حرف في الكلمات'),
  build: text('Put letters in order', 'Remettre des lettres dans l’ordre', 'ترتيب الحروف'),
};

const settings: Setting[] = [
  {
    id: 'mode', type: 'choice', label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
    options: LETTERS_MODES.map((value) => ({ value, label: MODE_NAMES[value] })),
    get: ({ mode }) => mode,
    set: (config, value) => ({ ...config, mode: value as LettersMode }),
  },
  amount('gaps', 1, 4, text('Missing letters', 'Lettres manquantes', 'عدد الحروف الناقصة'), isIn('missing')),
  toggle('keyboard', text('Choose from the whole keyboard', 'Choisir sur tout le clavier', 'الاختيار من لوحة المفاتيح كلها'), isIn('missing')),
  amount('choices', 2, 6, text('Letters to choose from', 'Lettres proposées', 'عدد الحروف المعروضة'), isIn('missing')),
  {
    id: 'help', type: 'choice', level: true, visible: isIn('guess'), label: text('What is known about the word', 'Ce que l’on sait du mot', 'ما نعرفه عن الكلمة'),
    options: [
      { value: 'picture', label: text('Its picture', 'Son image', 'صورتها') },
      { value: 'kind', label: text('What kind of thing it is', 'De quoi il s’agit, par exemple un animal', 'نوعها، مثل الحيوانات') },
      { value: 'none', label: text('Nothing', 'Rien', 'لا شيء') },
    ],
    get: (config, level) => config.levels[level].help,
    set: (config, value, level) => setLevel(config, level, { help: value as LettersLevel['help'] }),
  },
  {
    id: 'ask', type: 'choice', level: true, visible: isIn('in-word'), label: text('What to look for', 'Ce que l’on cherche', 'ما نبحث عنه'),
    options: [
      { value: 'first', label: text('A letter at the beginning', 'Une lettre au début', 'حرف في أول الكلمة') },
      { value: 'anywhere', label: text('A letter anywhere in the word', 'Une lettre n’importe où dans le mot', 'حرف في أي مكان من الكلمة') },
      { value: 'sound', label: text('Letters that make one sound together, such as “sh”', 'Des lettres qui forment un seul son, comme « ou »', 'حرف مد مثل ـُو') },
    ],
    get: (config, level) => config.levels[level].ask,
    set: (config, value, level) => setLevel(config, level, { ask: value as LettersLevel['ask'] }),
  },
  {
    id: 'wanted', type: 'lines', lines: 12, letters: 4, visible: isIn('in-word'), label: text('Your own letters', 'Vos propres lettres', 'حروف من اختياركم'),
    help: text(
      'One in each line. Leave it empty, and the game chooses. A letter that is in none of the words is left out.',
      'Une par ligne. Laissez vide, et le jeu choisit. Une lettre absente de tous les mots n’est pas utilisée.',
      'حرف واحد في كل سطر. إذا بقي المكان فارغًا تختار اللعبة. ولا يظهر حرف غير موجود في أي كلمة.',
    ),
    example: text('m', 'm', 'م'),
    get: ({ wanted }) => wanted,
    set: (config, wanted) => ({ ...config, wanted }),
  },
  amount('balloons', 3, 8, text('Balloons', 'Ballons', 'عدد البالونات'), isIn('in-word')),
  amount('longest', 3, 16, text('Letters of the longest word', 'Lettres du mot le plus long', 'عدد حروف أطول كلمة'), isIn('missing', 'guess')),
  amount('pieces', 3, 10, text('Letters of the longest word', 'Lettres du mot le plus long', 'عدد حروف أطول كلمة'), isIn('build')),
  toggle('outline', text('The word can be seen faintly', 'Le mot se voit en transparence', 'تظهر الكلمة باهتة في مكانها'), isIn('build')),
  amount('extra', 0, 2, text('Letters too many', 'Lettres en trop', 'عدد الحروف الزائدة'), isIn('build')),
  amount('rounds', 1, 20, text('Rounds', 'Manches', 'الجولات')),
];

/** A name that is too long, or that has other signs than this game can use. */
const cannotBeUsed = ({ id, name }: Resource, lang: Lang): ConfigIssue => ({
  level: 'warning', slotId: 'items', resourceId: id,
  message: text(
    `"${name[lang]}" is too long for this game or has other signs than letters. It is left out.`,
    `« ${name[lang]} » est trop long pour ce jeu ou contient autre chose que des lettres. Ce mot ne sera pas utilisé.`,
    `الاسم "${name[lang]}" طويل على هذه اللعبة أو فيه علامات غير الحروف، لذلك لا يظهر فيها.`,
  ),
});
const NO_WORDS = text('None of these names can be used. Add pictures with short names.', 'Aucun de ces noms ne convient. Ajoutez des images aux noms courts.', 'لا يصلح أي من هذه الأسماء. أضف صورًا أسماؤها قصيرة.');
const NO_QUESTION = text(
  'Add more pictures: some whose names have a letter in common, and two without it.',
  'Ajoutez des images : certaines dont le nom contient la même lettre, et deux dont le nom ne la contient pas.',
  'أضف صورًا أخرى: بعضها في أسمائه حرف مشترك، واثنتان من دونه.',
);

const TITLES: Record<LettersMode, { template: string; title: ReturnType<typeof text>; reason: ReturnType<typeof text>; from: number; score: number }> = {
  missing: {
    template: 'the-missing-letter', from: 1, score: 0.6, title: text('The missing letter', 'La lettre qui manque', 'الْحَرْفُ النَّاقِص'),
    reason: text('Each name can lose a letter.', 'Chaque nom peut perdre une lettre.', 'يمكن أن ينقص من كل اسم حرف.'),
  },
  build: {
    template: 'build-the-word', from: 1, score: 0.5, title: text('Build the word', 'Construis le mot', 'لِنَبْنِ الْكَلِمَة'),
    reason: text('The letters of these names can be put in order.', 'Les lettres de ces noms peuvent être remises dans l’ordre.', 'يمكن ترتيب حروف هذه الأسماء.'),
  },
  guess: {
    template: 'guess-the-word', from: 4, score: 0.4, title: text('Guess the word', 'Devine le mot', 'لِنَحْزِرِ الْكَلِمَة'),
    reason: text('These names can be guessed letter by letter.', 'Ces noms se devinent lettre par lettre.', 'يمكن حزر هذه الأسماء حرفًا حرفًا.'),
  },
  'in-word': {
    template: 'letter-in-the-word', from: 6, score: 0.5, title: text('Letters on balloons', 'Des lettres en ballon', 'حُرُوفٌ عَلَى الْبَالُونَات'),
    reason: text('Some of these names have a letter in common.', 'Certains de ces noms ont une lettre en commun.', 'في بعض هذه الأسماء حرف مشترك.'),
  },
};

export const letters: EngineLogic<LettersConfig, LettersRound> = {
  id: 'letters',
  version: '1.0.0',
  name: text('Playing with letters', 'Jouer avec les lettres', 'لِنَلْعَبْ بِالْحُرُوف'),
  description: text(
    'Words and their letters: find what is missing, guess a hidden word, look for a letter, put letters in order.',
    'Les mots et leurs lettres : trouver ce qui manque, deviner un mot caché, chercher une lettre, remettre des lettres dans l’ordre.',
    'الكلمات وحروفها: إيجاد الناقص وحزر كلمة مخفية والبحث عن حرف وترتيب الحروف.',
  ),
  schema: zLettersConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zLettersConfig.parse({ ...startingConfig('letters', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: ({ mode, levels }, difficulty) => {
    const { gaps, ask } = levels[difficulty];
    if (mode === 'guess') return text('Guess the word, letter by letter.', 'Devine le mot, lettre par lettre.', 'لِنَحْزِرِ الْكَلِمَةَ حَرْفًا حَرْفًا.');
    if (mode === 'build') return text('Put the letters in order.', 'Remets les lettres dans l’ordre.', 'لِنُرَتِّبِ الْحُرُوف.');
    if (mode === 'missing') {
      if (gaps === 1) return text('Which letter is missing?', 'Quelle lettre manque ?', 'مَا الْحَرْفُ النَّاقِصُ؟');
      // Short words have only one gap, even where two are asked for.
      if (gaps === 2) return text('What is missing in this word?', 'Que manque-t-il dans ce mot ?', 'مَاذَا يَنْقُصُ فِي هٰذِهِ الْكَلِمَةِ؟');
      return text('Which letters are missing?', 'Quelles lettres manquent ?', 'مَا الْحُرُوفُ النَّاقِصَةُ؟');
    }
    return {
      first: text('Which word begins with this letter?', 'Quel mot commence par cette lettre ?', 'أَيُّ كَلِمَةٍ تَبْدَأُ بِهٰذَا الْحَرْفِ؟'),
      anywhere: text('Where is this letter hiding?', 'Où se cache cette lettre ?', 'أَيْنَ يَخْتَبِئُ هٰذَا الْحَرْفُ؟'),
      sound: text('Where are these letters hiding?', 'Où se cachent ces lettres ?', 'أَيْنَ يَخْتَبِئُ هٰذَا الصَّوْتُ؟'),
    }[ask];
  },
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text(
        'Children play with their names, in the language of the game.',
        'Les enfants jouent avec leurs noms, dans la langue du jeu.',
        'يلعب الأطفال بأسمائها بلغة اللعبة.',
      ),
      kinds: ['object', 'animal', 'character'],
      min: 1,
      max: 120,
      needs: ({ mode }) => (mode === 'in-word' ? 3 : 1),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings,

  validate: (config, ctx) => {
    const few = tooFew(config.items, ctx, config.mode === 'in-word' ? 3 : 1);
    if (few.length > 0) return few;
    const isEmpty = config.mode === 'in-word' ? questionsFor(config, ctx, 'anywhere').length === 0 : entriesIn(config, ctx).length === 0;
    const issues = nameIssues(config.items, ctx).map((issue): ConfigIssue => ({ ...issue, level: 'warning' }));
    const odd = available(config.items, ctx).filter((item) => {
      const word = wordOf(item, ctx.lang);
      return item.name[ctx.lang]?.trim() && (word === null || !isGood(word, config.mode));
    });
    return [
      ...(isEmpty ? [{ level: 'error' as const, slotId: 'items', message: config.mode === 'in-word' && entriesIn(config, ctx).length > 0 ? NO_QUESTION : NO_WORDS }] : []),
      ...issues,
      ...odd.map((item) => cannotBeUsed(item, ctx.lang)),
    ];
  },
  plan: planRounds,

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter((resource) => isPicture(resource) && resource.kind !== 'letter' && resource.kind !== 'number' && resource.kind !== 'shape');
    const byId = new Map(pictures.map((resource) => [resource.id, resource]));
    const ideas = LETTERS_MODES.flatMap((mode) => {
      const { template, title, reason, from, score } = TITLES[mode];
      const usable = entriesIn({ items: [...byId.keys()], mode }, { lang, resource: (id) => byId.get(id) }).map(({ resource }) => resource);
      if (usable.length < from) return [];
      const config = letters.createConfig({ resources: usable, catalog, preset: { mode } });
      if (mode === 'in-word' && questionsFor(config, { lang, resource: (id) => byId.get(id) }, 'anywhere').length < 3) return [];
      return [{ id: `letters:${mode}`, templateId: template, engineId: 'letters' as const, title, reason, config: config as unknown as Record<string, unknown>, score: clamp((usable.length / 10) * score, 0.15, score) }];
    });
    return { ideas, missing: missingNames(pictures, TITLES.missing.title) };
  },
};
