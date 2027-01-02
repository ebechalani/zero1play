import { forLevel, type ConfigIssue, type EngineLogic, type Lang, type PlanContext, type Resource, type Rng, type SettingSpec } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, clamp, isPicture, missingNames, nameIssues, targetsFor, text, tooFew, uniqueByName } from '../kit/pictures.ts';
import { alphabetOf, beginning, lettersIn, LONGEST_WORD, wordOf } from './words.ts';

export const TYPING_MODES = ['free', 'letters', 'words', 'dice', 'write'] as const;
export type TypingMode = (typeof TYPING_MODES)[number];
/** What brings a letter down. */
export const CARRIERS = ['parachute', 'balloon', 'leaf'] as const;

const zTypingConfig = z.object({
  mode: z.enum(TYPING_MODES).default('letters'),
  /** Pictures for words, and for the keys in free play. */
  items: zIds(),
  /** Keys as on a real keyboard, or in the order of the alphabet. */
  layout: z.enum(['standard', 'abc']).default('standard'),
  /** é has to be é, and أ has to be أ. Otherwise e and ا are good as well. */
  accents: z.boolean().default(false),
  levels: zLevels(
    {
      /** What comes down, in one round and at the same time. */
      count: z.number().int().min(1).max(15),
      together: z.number().int().min(1).max(5),
      pace: z.enum(['slow', 'medium', 'fast']),
      /** How many letters of the alphabet a game uses. */
      different: z.number().int().min(2).max(28),
      capitals: z.enum(['upper', 'lower', 'both']),
      /** The key of the next letter glows. */
      glow: z.boolean(),
      /** Letters of a word. The shortest is only a wish. */
      shortest: z.number().int().min(1).max(LONGEST_WORD),
      longest: z.number().int().min(2).max(LONGEST_WORD),
      /** What helps to write a word: its letters in their places, the word below the picture, or the word for a moment. */
      sight: z.enum(['letters', 'word', 'moment']),
      /** The largest number of dots, in the first round and in the last ones. */
      first: z.number().int().min(2).max(12),
      most: z.number().int().min(2).max(12),
      rounds: z.number().int().min(1).max(20),
    },
    {
      1: { count: 5, together: 1, pace: 'slow', different: 8, capitals: 'upper', glow: true, shortest: 1, longest: 4, sight: 'letters', first: 3, most: 6, rounds: 3 },
      2: { count: 7, together: 3, pace: 'medium', different: 16, capitals: 'both', glow: false, shortest: 4, longest: 7, sight: 'word', first: 6, most: 6, rounds: 3 },
      3: { count: 9, together: 4, pace: 'fast', different: 28, capitals: 'both', glow: false, shortest: 5, longest: 12, sight: 'moment', first: 9, most: 12, rounds: 4 },
    },
  ),
});
export type TypingConfig = z.output<typeof zTypingConfig>;
export type TypingLevel = TypingConfig['levels'][1];

/** How things come down. */
export interface Falling {
  together: number;
  /** Seconds from the top to the grass. */
  seconds: number;
  carrier: (typeof CARRIERS)[number];
  /** Where each of them would like to come down: 0 is left, 1 is right. */
  spots: number[];
}
/** Free play has other keys at every level: a few large ones, all letters, and the digits as well. */
const FREE_KEYS = { 1: 'few', 2: 'letters', 3: 'all' } as const;
export interface FreeRound { mode: 'free'; itemIds: string[]; keys: (typeof FREE_KEYS)[1 | 2 | 3] }
export interface WriteRound { mode: 'write' }
export interface LettersRound extends Falling { mode: 'letters'; signs: string[]; glow: boolean }
export interface WordRound { mode: 'words'; resourceId: string; word: string; sight: TypingLevel['sight']; glow: boolean }
export interface DiceRound extends Falling { mode: 'dice'; dice: Dots[]; most: number }
/** One die has one number, a pair of dice and a domino have two. */
export interface Dots { kind: 'die' | 'domino'; dots: number[] }
export type TypingRound = FreeRound | WriteRound | LettersRound | WordRound | DiceRound;

const SECONDS = { slow: 15, medium: 11, fast: 8 };
/** Every round is a little faster than the one before. */
const FASTER = 0.93;

const falling = (rng: Rng, level: TypingLevel, round: number, count: number): Falling => ({
  together: level.together,
  seconds: Math.round(SECONDS[level.pace] * Math.max(0.6, FASTER ** round) * 10) / 10,
  carrier: CARRIERS[round % CARRIERS.length],
  spots: Array.from({ length: count }, () => Math.round(rng.next() * 100) / 100),
});

/** Capital or small. A capital I and a small l look the same, so these two always come in their other form. */
function shaped(rng: Rng, letter: string, capitals: TypingLevel['capitals'], lang: Lang): string {
  // Arabic has no capitals, but its letters look different at the beginning of a word.
  if (lang === 'ar') return capitals === 'both' && rng.next() < 0.5 ? beginning(letter) : letter;
  const isUpper = capitals === 'upper' || (capitals === 'both' && letter !== 'i' && (letter === 'l' || rng.next() < 0.5));
  return isUpper ? letter.toUpperCase() : letter;
}

function planLetters({ rng, rules, lang }: PlanContext, level: TypingLevel, rounds: number): LettersRound[] {
  const alphabet = alphabetOf(lang);
  const letters = rules.shuffle ? rng.sample(alphabet, level.different) : alphabet.slice(0, level.different);
  const signs = targetsFor(rng, letters, rounds * level.count, rules.shuffle).map((letter) => shaped(rng, letter, level.capitals, lang));
  return Array.from({ length: rounds }, (_, round) => ({
    mode: 'letters', signs: signs.slice(round * level.count, (round + 1) * level.count), glow: level.glow, ...falling(rng, level, round, level.count),
  }));
}

const usableWords = (config: TypingConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>) =>
  uniqueByName(available(config.items, ctx).filter((item) => wordOf(item, ctx.lang) !== null), ctx.lang).map((item) => ({ item, word: wordOf(item, ctx.lang)! }));

function planWords(config: TypingConfig, ctx: PlanContext, level: TypingLevel, rounds: number): WordRound[] {
  const { rng, rules } = ctx;
  const words = usableWords(config, ctx).map((entry) => ({ ...entry, length: lettersIn(entry.word) }));
  // Better a word that is too long than no game. Four different ones are enough to play with.
  const byLength = [...words].sort((a, b) => a.length - b.length);
  const short = words.filter(({ length }) => length <= level.longest);
  const allowed = short.length >= Math.min(4, words.length) ? short : byLength.slice(0, 4);
  const long = allowed.filter(({ length }) => length >= level.shortest);
  const chosen = targetsFor(rng, long.length >= Math.min(rounds, 4) ? long : allowed, rounds, rules.shuffle);
  // The short ones first, so that it gets a little harder.
  if (rules.shuffle) chosen.sort((a, b) => a.length - b.length);
  return chosen.map(({ item, word }) => ({ mode: 'words', resourceId: item.id, word, sight: level.sight, glow: level.glow }));
}

/** All numbers of dots from 1 to 6 on a die. Above that, two dice or a domino with the same sum. */
function dotsFor(rng: Rng, total: number, isPair: boolean): Dots {
  if (!isPair) return { kind: 'die', dots: [total] };
  const kind = rng.next() < 0.5 ? 'domino' : 'die';
  // A domino has empty halves, a die has not.
  const least = kind === 'domino' ? 0 : 1;
  const first = rng.int(Math.max(least, total - 6), Math.min(6, total - least));
  return { kind, dots: [first, total - first] };
}

function planDice({ rng, rules }: PlanContext, level: TypingLevel, rounds: number): DiceRound[] {
  return Array.from({ length: rounds }, (_, round) => {
    const most = round === 0 ? Math.min(level.first, level.most) : level.most;
    const isPair = level.most > 6;
    // A pair with one dot would begin like ten, eleven and twelve.
    const totals = Array.from({ length: most }, (_, i) => i + 1).filter((total) => !isPair || total > 1);
    const dice = targetsFor(rng, totals, level.count, rules.shuffle).map((total) => dotsFor(rng, total, isPair));
    return { mode: 'dice', dice, most, ...falling(rng, level, round, level.count), carrier: 'parachute' };
  });
}

const MODE_NAMES: Record<TypingMode, ReturnType<typeof text>> = {
  free: text('Press any key', 'Appuyer sur n’importe quelle touche', 'الضغط على أي مفتاح'),
  letters: text('Catch letters that come down', 'Attraper des lettres qui descendent', 'التقاط حروف تهبط'),
  words: text('Type the words of pictures', 'Écrire les mots des images', 'كتابة أسماء الصور'),
  dice: text('Count dots and type the number', 'Compter des points et taper le nombre', 'عدّ النقاط وكتابة العدد'),
  write: text('Write freely', 'Écrire librement', 'الكتابة الحرة'),
};

type Setting = SettingSpec<TypingConfig>;
const isIn = (...modes: TypingMode[]) => ({ mode }: TypingConfig) => modes.includes(mode);
/** A number that each level has for itself. */
const amount = (id: 'count' | 'together' | 'different' | 'longest' | 'most' | 'rounds', min: number, max: number, label: Setting['label'], visible: Setting['visible']): Setting => ({
  id, type: 'number', level: true, label, visible, min, max,
  get: (config, level) => config.levels[level][id],
  set: (config, value, level) => setLevel(config, level, { [id]: value }),
});

const settings: Setting[] = [
  {
    id: 'mode', type: 'choice', label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
    options: TYPING_MODES.map((value) => ({ value, label: MODE_NAMES[value] })),
    get: ({ mode }) => mode,
    set: (config, value) => ({ ...config, mode: value as TypingMode }),
  },
  amount('different', 2, 28, text('Different letters', 'Lettres différentes', 'عدد الحروف المختلفة'), isIn('letters')),
  {
    id: 'capitals', type: 'choice', level: true, visible: isIn('letters'), label: text('Shapes of the letters', 'Formes des lettres', 'أشكال الحروف'),
    help: text(
      'In Arabic, “Both” also shows letters as they look at the beginning of a word.',
      'En arabe, « Les deux » montre aussi les lettres comme au début d’un mot.',
      'في العربية، يُظهر خيار «النوعان» الحروف أيضًا كما تُكتب في أول الكلمة.',
    ),
    options: [
      { value: 'upper', label: text('Capital letters', 'Majuscules', 'حروف كبيرة') },
      { value: 'lower', label: text('Small letters', 'Minuscules', 'حروف صغيرة') },
      { value: 'both', label: text('Both', 'Les deux', 'النوعان') },
    ],
    get: (config, level) => config.levels[level].capitals,
    set: (config, value, level) => setLevel(config, level, { capitals: value as TypingLevel['capitals'] }),
  },
  {
    id: 'pace', type: 'choice', level: true, visible: isIn('letters', 'dice'), label: text('They come down', 'Vitesse', 'سرعة الهبوط'),
    options: [
      { value: 'slow', label: text('Slowly', 'Lente', 'بطيئة') },
      { value: 'medium', label: text('A little faster', 'Moyenne', 'متوسطة') },
      { value: 'fast', label: text('Fast', 'Rapide', 'سريعة') },
    ],
    get: (config, level) => config.levels[level].pace,
    set: (config, value, level) => setLevel(config, level, { pace: value as TypingLevel['pace'] }),
  },
  amount('together', 1, 5, text('At the same time', 'En même temps', 'في الوقت نفسه'), isIn('letters', 'dice')),
  amount('most', 2, 12, text('Largest number', 'Plus grand nombre', 'أكبر عدد'), isIn('dice')),
  {
    id: 'sight', type: 'choice', level: true, visible: isIn('words'), label: text('Help with the word', 'Aide pour le mot', 'المساعدة في كتابة الكلمة'),
    options: [
      { value: 'letters', label: text('Its letters stand in their places', 'Ses lettres sont à leur place', 'الحروف ظاهرة في أماكنها') },
      { value: 'word', label: text('It stands below the picture', 'Il est écrit sous l’image', 'الكلمة مكتوبة تحت الصورة') },
      { value: 'moment', label: text('It can be seen for a moment', 'On le voit un instant', 'تظهر الكلمة لحظة ثم تختفي') },
    ],
    get: (config, level) => config.levels[level].sight,
    set: (config, value, level) => setLevel(config, level, { sight: value as TypingLevel['sight'] }),
  },
  amount('longest', 2, LONGEST_WORD, text('Letters of the longest word', 'Lettres du mot le plus long', 'عدد حروف أطول كلمة'), isIn('words')),
  {
    id: 'glow', type: 'toggle', level: true, visible: isIn('letters', 'words'), label: text('The right key glows', 'La bonne touche brille', 'المفتاح الصحيح يضيء'),
    get: (config, level) => config.levels[level].glow,
    set: (config, glow, level) => setLevel(config, level, { glow }),
  },
  {
    id: 'accents', type: 'toggle', visible: isIn('words'), label: text('Accents and hamza count', 'Les accents et la hamza comptent', 'احتساب الهمزة والعلامات الفرنسية'),
    help: text('Otherwise e is accepted for é, and ا for أ.', 'Sinon, e est accepté pour é, et ا pour أ.', 'وإلا تُقبل ا بدل أ و e بدل é.'),
    get: ({ accents }) => accents,
    set: (config, accents) => ({ ...config, accents }),
  },
  amount('count', 1, 15, text('How many come down in a round', 'Nombre par manche', 'العدد في كل جولة'), isIn('letters', 'dice')),
  amount('rounds', 1, 20, text('Rounds', 'Manches', 'الجولات'), isIn('letters', 'words', 'dice')),
  {
    id: 'layout', type: 'choice', advanced: true, visible: ({ mode }) => mode !== 'dice', label: text('Order of the keys', 'Ordre des touches', 'ترتيب المفاتيح'),
    options: [
      { value: 'standard', label: text('As on a real keyboard', 'Comme sur un vrai clavier', 'كما في لوحة المفاتيح الحقيقية') },
      { value: 'abc', label: text('In the order of the alphabet', 'Dans l’ordre de l’alphabet', 'بترتيب الحروف الهجائية') },
    ],
    get: ({ layout }) => layout,
    set: (config, value) => ({ ...config, layout: value as TypingConfig['layout'] }),
  },
];

/** A name that is written with signs that are on no key, or that is too long for a phone. */
const cannotBeTyped = ({ id, name }: Resource, lang: Lang): ConfigIssue => ({
  level: 'warning', slotId: 'items', resourceId: id,
  message: text(
    `"${name[lang]}" is too long or has other signs than letters. It is left out.`,
    `« ${name[lang]} » est trop long ou contient autre chose que des lettres. Ce mot ne sera pas utilisé.`,
    `الاسم "${name[lang]}" طويل جدًا أو فيه علامات غير الحروف، لذلك لا يظهر في اللعبة.`,
  ),
});

/** Nothing is as short as the teacher wished. Then the shortest names come, and not without saying so. */
function longerThanWished(config: TypingConfig, ctx: PlanContext): ConfigIssue[] {
  const lengths = usableWords(config, ctx).map(({ word }) => lettersIn(word));
  return ([1, 2, 3] as const)
    .filter((level) => lengths.length > 0 && Math.min(...lengths) > config.levels[level].longest)
    .map((level) => {
      const { longest } = config.levels[level];
      return {
        level: 'warning',
        slotId: 'items',
        message: text(
          `Level ${level}: every name has more than ${longest} letters. The shortest ones appear instead.`,
          `Niveau ${level} : tous les noms ont plus de ${longest} lettres. Ce sont donc les plus courts qui apparaissent.`,
          `المستوى ${level}: عدد حروف كل اسم أكبر من ${longest}، لذلك تظهر أقصر الأسماء.`,
        ),
      };
    });
}

export const typing: EngineLogic<TypingConfig, TypingRound> = {
  id: 'typing',
  version: '1.0.0',
  name: text('The keyboard', 'Le clavier', 'لَوْحَةُ الْمَفَاتِيح'),
  description: text(
    'Get to know the keyboard: press any key, catch letters, type words and numbers, write a page.',
    'Découvrir le clavier : appuyer sur les touches, attraper des lettres, taper des mots et des nombres, écrire une page.',
    'التعرف إلى لوحة المفاتيح: الضغط على المفاتيح والتقاط الحروف وكتابة الكلمات والأعداد وكتابة صفحة.',
  ),
  schema: zTypingConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zTypingConfig.parse({ ...startingConfig('typing', catalog, preset), items: resources.filter(isPicture).map(({ id }) => id) }),
  instructions: ({ mode }) =>
    ({
      free: text('Press any key!', 'Appuie sur une touche !', 'لِنَضْغَطْ عَلَى أَيِّ مِفْتَاح!'),
      letters: text('Find the letter on the keyboard.', 'Trouve la lettre sur le clavier.', 'لِنَبْحَثْ عَنِ الْحَرْفِ عَلَى لَوْحَةِ الْمَفَاتِيح.'),
      words: text('Write the word.', 'Écris le mot.', 'لِنَكْتُبِ الْكَلِمَة.'),
      dice: text('Count the dots and press the number.', 'Compte les points et appuie sur le nombre.', 'نَعُدُّ النِّقَاطَ وَنَضْغَطُ عَلَى الْعَدَد.'),
      write: text('This page is yours. Write what you like.', 'Cette page est à toi. Écris ce que tu veux.', 'هٰذِهِ صَفْحَتُنَا. لِنَكْتُبْ مَا نُحِبّ.'),
    })[mode],
  // Letters, dice and a white page need no pictures, but a teacher may change the game later.
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text(
        'For typing words, and to appear with their first letter when a key is pressed. The other games need none.',
        'Pour écrire les mots, ou pour apparaître avec leur première lettre quand on appuie sur une touche. Les autres jeux n’en ont pas besoin.',
        'لكتابة الكلمات، أو لتظهر مع حرفها الأول عند الضغط على مفتاح. لا تحتاج الألعاب الأخرى إلى صور.',
      ),
      kinds: ['object', 'animal', 'character'],
      min: 0,
      max: 120,
      needs: ({ mode }) => (mode === 'words' ? 1 : mode === 'free' ? 0 : null),
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings,

  validate: (config, ctx) => {
    if (config.mode !== 'words') return [];
    const few = tooFew(config.items, ctx, 1);
    if (few.length > 0) return few;
    const issues = nameIssues(config.items, ctx).map((issue): ConfigIssue => ({ ...issue, level: 'warning' }));
    const odd = available(config.items, ctx).filter((item) => item.name[ctx.lang]?.trim() && wordOf(item, ctx.lang) === null);
    const none = text('None of these names can be typed. Add pictures with short names.', 'Aucun de ces noms ne peut être écrit. Ajoutez des images aux noms courts.', 'لا يمكن كتابة أي من هذه الأسماء. أضف صورًا أسماؤها قصيرة.');
    return [...(usableWords(config, ctx).length === 0 ? [{ level: 'error' as const, slotId: 'items', message: none }] : []), ...issues, ...odd.map((item) => cannotBeTyped(item, ctx.lang)), ...longerThanWished(config, ctx)];
  },
  plan: (config, ctx) => {
    const level = forLevel(config.levels, ctx.difficulty);
    const isFree = config.mode === 'free' || config.mode === 'write';
    const rounds = ctx.rules.rounds ?? (isFree ? 1 : level.rounds);
    switch (config.mode) {
      case 'free': return Array.from({ length: rounds }, () => ({ mode: 'free', itemIds: available(config.items, ctx).map(({ id }) => id), keys: FREE_KEYS[ctx.difficulty] }));
      case 'write': return Array.from({ length: rounds }, () => ({ mode: 'write' }));
      case 'letters': return planLetters(ctx, level, rounds);
      case 'words': return planWords(config, ctx, level, rounds);
      case 'dice': return planDice(ctx, level, rounds);
    }
  },

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter((resource) => isPicture(resource) && resource.kind !== 'letter' && resource.kind !== 'number');
    const named = pictures.filter((resource) => wordOf(resource, lang) !== null);
    const config = (mode: TypingMode, items: Resource[]) => typing.createConfig({ resources: items, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    return {
      ideas: [
        ...(named.length > 0
          ? [{
              id: 'typing:words', templateId: 'type-the-words', engineId: 'typing' as const, title: text('Type the words', 'Écris les mots', 'لِنَكْتُبِ الْكَلِمَات'),
              reason: text('Their names can be written letter by letter.', 'Leurs noms s’écrivent lettre par lettre.', 'يمكن كتابة أسمائها حرفًا حرفًا.'),
              config: config('words', named), score: clamp(named.length / 12, 0.2, 0.6),
            }]
          : []),
        ...(pictures.length >= 10
          ? [{
              id: 'typing:free', templateId: 'press-any-key', engineId: 'typing' as const, title: text('Press any key', 'Appuie sur une touche', 'لِنَضْغَطْ عَلَى أَيِّ مِفْتَاح'),
              reason: text('Each picture appears with its first letter.', 'Chaque image apparaît avec sa première lettre.', 'تظهر كل صورة مع حرفها الأول.'),
              config: config('free', pictures), score: 0.3,
            }]
          : []),
      ],
      missing: missingNames(pictures, text('Type the words', 'Écris les mots', 'لِنَكْتُبِ الْكَلِمَات')),
    };
  },
  // A page of words can be written with a pencil. Letters that fall cannot.
  printable: ({ mode }) => mode === 'words',
  help: ({ mode }) => (mode === 'free' || mode === 'write' ? 'none' : mode === 'words' ? 'answer' : 'tips'),
  levelled: ({ mode }) => mode !== 'write',
};
