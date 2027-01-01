import { forLevel, pickText, type ConfigIssue, type EngineLogic, type LocalizedText, type PlanContext } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text } from '../kit/pictures.ts';
import { SENTENCES } from './instructions.ts';
import { LARGEST } from './roman.ts';
import { planRounds, taskOf, type CodesRound } from './rounds.ts';
import { wordFor } from './tables.ts';

export type { CodesRound } from './rounds.ts';

export const CODES_MODES = ['braille', 'morse', 'roman', 'binary'] as const;

const zCodesConfig = z.object({
  mode: z.enum(CODES_MODES).default('braille'),
  /** Pictures whose names are written in signs. Without them the game has words of its own. */
  items: zIds(),
  levels: zLevels(
    {
      /** `auto` is what suits the kind of writing at this level. */
      task: z.enum(['auto', 'read', 'write', 'both']),
      /** Braille and Morse code: whole words instead of single letters. */
      words: z.boolean(),
      /** Roman numerals: the largest number. */
      max: z.number().int().min(5).max(LARGEST),
      /** Lamps: how many there are at most. */
      lamps: z.number().int().min(2).max(8),
      /** Numbers are typed, not chosen. */
      typed: z.boolean(),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { task: 'auto', words: false, max: 12, lamps: 3, typed: false, rounds: 6 },
      2: { task: 'auto', words: false, max: 50, lamps: 5, typed: false, rounds: 6 },
      3: { task: 'auto', words: true, max: 399, lamps: 8, typed: true, rounds: 6 },
    },
  ),
});
export type CodesConfig = z.output<typeof zCodesConfig>;

const usesLetters = ({ mode }: CodesConfig) => mode === 'braille' || mode === 'morse';

const NO_NAMES = text(
  'None of these pictures has a name of three to five letters. The game uses its own words.',
  'Aucune de ces images n’a un nom de trois à cinq lettres. Le jeu utilise ses propres mots.',
  'لا توجد صورة اسمها من ثلاثة إلى خمسة أحرف. تستخدم اللعبة كلماتها الخاصة.',
);
const ONLY_LETTERS = text(
  'The pictures are only used for whole words. Switch on “Whole words” for a level.',
  'Les images ne servent que pour les mots entiers. Activez « Mots entiers » pour un niveau.',
  'تُستخدم الصور للكلمات الكاملة فقط. فعّلوا «كلمات كاملة» لأحد المستويات.',
);

/** Nobody should look for a picture that never comes. */
function validate(config: CodesConfig, ctx: PlanContext): ConfigIssue[] {
  const { mode, items, levels } = config;
  if ((mode !== 'braille' && mode !== 'morse') || items.length === 0) return [];
  const warning = (message: LocalizedText): ConfigIssue[] => [{ level: 'warning', message }];
  if (!([1, 2, 3] as const).some((level) => levels[level].words)) return warning(ONLY_LETTERS);
  // A few long names are usual, because every language has its own.
  return available(items, ctx).some(({ name }) => wordFor(mode, ctx.lang, pickText(name, ctx.lang))) ? [] : warning(NO_NAMES);
}

export const codes: EngineLogic<CodesConfig, CodesRound> = {
  id: 'codes',
  version: '1.0.0',
  name: text('Secret writing', 'Écritures secrètes', 'كِتَابَاتٌ سِرِّيَّة'),
  description: text(
    'Read and write braille, Morse code, Roman numerals and binary numbers.',
    'Lire et écrire en braille, en morse, en chiffres romains et en binaire.',
    'قراءة وكتابة بطريقة برايل وشيفرة مورس والأرقام الرومانية والنظام الثنائي.',
  ),
  schema: zCodesConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zCodesConfig.parse({ ...startingConfig('codes', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: (config, difficulty, round) => {
    const { words } = forLevel(config.levels, difficulty);
    const task = !round ? taskOf(config, difficulty) : round.kind.startsWith('read') ? 'read' : 'write';
    if (config.mode === 'roman' || config.mode === 'binary') return SENTENCES[config.mode][task];
    return SENTENCES[`${config.mode}${words ? 'Words' : 'Letters'}`][task];
  },
  resourceIds: (config) => (usesLetters(config) ? config.items : []),

  slots: [
    {
      id: 'items',
      label: text('Words from pictures', 'Mots tirés d’images', 'كلمات من الصور'),
      help: text(
        'For whole words in braille and Morse code. Names with three to five letters are used. Without pictures, the game has its own words.',
        'Pour les mots entiers en braille et en morse. Le jeu utilise les noms de trois à cinq lettres. Sans images, il a ses propres mots.',
        'للكلمات الكاملة بطريقة برايل وشيفرة مورس. تستخدم اللعبة الأسماء المكونة من ثلاثة إلى خمسة أحرف، ولها كلماتها الخاصة إن لم تضف صورًا.',
      ),
      kinds: ['object', 'animal'],
      min: 0,
      max: 60,
      needs: (config) => (usesLetters(config) ? 0 : null),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('Kind of writing', 'Type d’écriture', 'نوع الكتابة'),
      options: [
        { value: 'braille', label: text('Braille', 'Braille', 'برايل') },
        { value: 'morse', label: text('Morse code', 'Morse', 'شيفرة مورس') },
        { value: 'roman', label: text('Roman numerals', 'Chiffres romains', 'الأرقام الرومانية') },
        { value: 'binary', label: text('Lamps (binary numbers)', 'Lampes (nombres binaires)', 'المصابيح (النظام الثنائي)') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as CodesConfig['mode'] }),
    },
    {
      id: 'task', type: 'choice', level: true,
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'auto', label: text('What suits the level', 'Selon le niveau', 'بحسب المستوى') },
        { value: 'read', label: text('Read', 'Lire', 'القراءة') },
        { value: 'write', label: text('Write', 'Écrire', 'الكتابة') },
        { value: 'both', label: text('Read and write in turns', 'Lire et écrire en alternance', 'القراءة والكتابة بالتناوب') },
      ],
      get: (config, level) => config.levels[level].task,
      set: (config, value, level) => setLevel(config, level, { task: value as CodesConfig['levels'][1]['task'] }),
    },
    {
      id: 'words', type: 'toggle', level: true, visible: usesLetters,
      label: text('Whole words', 'Mots entiers', 'كلمات كاملة'),
      get: (config, level) => config.levels[level].words,
      set: (config, words, level) => setLevel(config, level, { words }),
    },
    {
      id: 'max', type: 'number', level: true, min: 5, max: LARGEST, visible: ({ mode }) => mode === 'roman',
      label: text('Largest number', 'Plus grand nombre', 'أكبر عدد'),
      get: (config, level) => config.levels[level].max,
      set: (config, max, level) => setLevel(config, level, { max }),
    },
    {
      id: 'lamps', type: 'number', level: true, min: 2, max: 8, visible: ({ mode }) => mode === 'binary',
      label: text('Lamps', 'Lampes', 'المصابيح'),
      get: (config, level) => config.levels[level].lamps,
      set: (config, lamps, level) => setLevel(config, level, { lamps }),
    },
    {
      id: 'typed', type: 'toggle', level: true, advanced: true, visible: (config) => !usesLetters(config),
      label: text('Type numbers instead of choosing them', 'Taper les nombres au lieu de les choisir', 'كتابة الأعداد بدل اختيارها'),
      get: (config, level) => config.levels[level].typed,
      set: (config, typed, level) => setLevel(config, level, { typed }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate,
  plan: planRounds,

  suggest: ({ resources, catalog, lang }) => {
    const named = (code: 'braille' | 'morse') => resources.filter((resource) => isPicture(resource) && wordFor(code, lang, resource.name[lang] ?? ''));
    const idea = (code: 'braille' | 'morse', templateId: string, title: LocalizedText, score: number) => {
      const pictures = named(code);
      if (pictures.length < 3) return [];
      const words = { words: true };
      const config = codes.createConfig({ resources: pictures, catalog, preset: { mode: code, levels: { 1: words, 2: words, 3: words } } });
      return [{ id: `codes:${code}`, templateId, engineId: 'codes' as const, title, reason: text('The names are short words.', 'Les noms sont des mots courts.', 'الأسماء كلمات قصيرة.'), config, score }];
    };
    return {
      ideas: [
        ...idea('braille', 'read-with-fingers', text('Words made of dots', 'Des mots en points', 'كَلِمَاتٌ مِنْ نِقَاط'), 0.35),
        ...idea('morse', 'short-and-long', text('Words by telegraph', 'Des mots par télégraphe', 'كَلِمَاتٌ عَبْرَ التِّلِغْرَاف'), 0.3),
      ],
      missing: [],
    };
  },
};
