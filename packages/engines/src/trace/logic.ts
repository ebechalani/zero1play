import { firstLetter, forLevel, pickText, searchKey, type Difficulty, type EngineLogic, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, isPicture, targetsFor, text } from '../kit/pictures.ts';
import { ACCENTS, ARABIC, ARABIC_EASE, ARABIC_SIGNS, DIGITS, DIGITS_EASE, formsOf, LETTERS, LINES, SHAPES, type Alphabet, type ArabicLetter, type Form, type Line } from './signs.ts';

/** Some signs of an alphabet. An empty list means all of them. */
const zSome = <const Sign extends string>(signs: readonly Sign[]) =>
  z.array(z.enum(signs as unknown as [Sign, ...Sign[]])).max(signs.length * 2).default([]).transform((chosen) => signs.filter((sign) => chosen.includes(sign)));

const zTraceConfig = z.object({
  mode: z.enum(['lines', 'shapes', 'letters', 'digits']).default('letters'),
  letterCase: z.enum(['small', 'capitals', 'both']).default('small'),
  accents: z.boolean().default(false),
  latin: zSome(LETTERS),
  arabic: zSome(ARABIC),
  digits: zSome(DIGITS),
  shapes: zSome(SHAPES),
  lines: zSome(LINES),
  /** On the ways: who goes and where to, in pairs. With letters: what pops up when its name begins with the letter. */
  items: zIds(80),
  /** Those of them that look to the left. They turn around when the way leads to the right. */
  lookLeft: zIds(80),
  levels: zLevels(
    { rounds: z.number().int().min(1).max(20), forms: z.boolean() },
    { 1: { rounds: 4, forms: false }, 2: { rounds: 5, forms: false }, 3: { rounds: 6, forms: true } },
  ),
});
export type TraceConfig = z.output<typeof zTraceConfig>;

export interface TraceRound {
  alphabet: Alphabet;
  /** `a`, `ba`, `7`, `circle`, `zigzag`. */
  sign: string;
  /** Only for Arabic letters inside a word. */
  form?: Form;
  /** Who goes and where to, or what begins with the letter. */
  pictureIds: string[];
}

type Sign = Omit<TraceRound, 'pictureIds'>;

const WAYS: Record<Difficulty, readonly Line[]> = {
  1: ['straight', 'slope', 'hill', 'wave'],
  2: ['waves', 'zigzag', 'stairs', 'loop', 'wave'],
  3: ['zigzag', 'loops', 'bounce', 'castle', 'stairs', 'spiral'],
};
const FIGURES: Record<Difficulty, number> = { 1: 4, 2: 6, 3: SHAPES.length };

const some = <T extends string>(chosen: readonly T[], all: readonly T[]) => (chosen.length > 0 ? chosen : all);

/** Every sign that can come, from easy to hard. */
function signsOf(config: TraceConfig, { lang, numerals, difficulty }: Pick<PlanContext, 'lang' | 'numerals' | 'difficulty'>): Sign[] {
  const { mode, letterCase, levels } = config;
  if (mode === 'lines') return some(config.lines, WAYS[difficulty]).map((sign) => ({ alphabet: 'lines', sign }));
  if (mode === 'shapes') return some(config.shapes, SHAPES.slice(0, FIGURES[difficulty])).map((sign) => ({ alphabet: 'shapes', sign }));
  if (mode === 'digits') {
    const digits = DIGITS_EASE.filter((digit) => some(config.digits, DIGITS).includes(digit));
    return digits.map((sign) => ({ alphabet: lang === 'ar' && numerals === 'arabic' ? 'arabic-digits' : 'digits', sign }));
  }
  if (lang === 'ar') {
    const letters = ARABIC_EASE.filter((letter) => some(config.arabic, ARABIC).includes(letter)).map((sign): Sign => ({ alphabet: 'arabic', sign }));
    if (!forLevel(levels, difficulty).forms) return letters;
    // Alone first, and then with a neighbour on either side.
    return [...letters, ...letters.flatMap((letter) => formsOf(letter.sign).map((form): Sign => ({ ...letter, form })))];
  }
  const letters = [...some(config.latin, LETTERS), ...(config.accents && lang === 'fr' ? ACCENTS : [])];
  return letters.flatMap((letter): Sign[] => [
    ...(letterCase !== 'capitals' ? [{ alphabet: 'small' as const, sign: letter }] : []),
    ...(letterCase !== 'small' && !ACCENTS.includes(letter) ? [{ alphabet: 'capitals' as const, sign: letter.toUpperCase() }] : []),
  ]);
}

/** Whether the name of a picture begins with this letter: "Apple" with a and A, « éléphant » with é and not with e. */
function beginsWith(resource: Resource, { alphabet, sign }: Sign, lang: Lang): boolean {
  const first = firstLetter(pickText(resource.name, lang), lang);
  if (alphabet === 'arabic') return searchKey(first) === ARABIC_SIGNS[sign as ArabicLetter];
  return first === sign.toUpperCase();
}

const letterOf = (resource: Resource, lang: Lang) => {
  const first = firstLetter(pickText(resource.name, lang), lang);
  return lang === 'ar' ? ARABIC.find((letter) => ARABIC_SIGNS[letter] === searchKey(first)) : LETTERS.find((letter) => letter.toUpperCase() === first);
};

/** Who goes, and where to. A picture that is missing takes its partner with it, and nobody else changes the partner. */
const pairsOf = (items: readonly string[]) => Array.from({ length: Math.floor(items.length / 2) }, (_, i) => items.slice(2 * i, 2 * i + 2));

const options = <T extends string>(signs: readonly T[], label: (sign: T) => string) => signs.map((value) => ({ value, label: text(label(value), label(value), label(value)) }));
const ALL = text('None chosen means all of them.', 'Sans choix de votre part, tous sont utilisés.', 'إن لم تختر شيئًا استعملت كلها.');

export const trace: EngineLogic<TraceConfig, TraceRound> = {
  id: 'trace',
  version: '1.0.0',
  name: text('Follow and write', 'Suivre et écrire', 'لِنَتْبَعْ وَنَكْتُبْ'),
  description: text(
    'Follow a path with a finger, and learn to write shapes, letters and numbers in the right direction.',
    'Suivre un chemin du doigt et apprendre à tracer des formes, des lettres et des chiffres dans le bon sens.',
    'تتبع الطرق بالإصبع وتعلم كتابة الأشكال والحروف والأرقام في الاتجاه الصحيح.',
  ),
  schema: zTraceConfig,

  createConfig: ({ resources, catalog, preset }) => {
    const chosen = resources.filter(isPicture).map(({ id }) => id);
    const config = startingConfig('trace', catalog, preset);
    return zTraceConfig.parse(chosen.length > 0 ? { ...config, items: chosen } : config);
  },
  instructions: ({ mode }) =>
    mode === 'lines' ? text('Follow the path all the way home!', 'Suis le chemin jusqu’à la maison !', 'لِنَتْبَعِ الطَّرِيقَ إِلَى الْبَيْت!')
    : mode === 'shapes' ? text('Draw the shape with your finger.', 'Trace la forme avec ton doigt.', 'نَرْسُمُ الشَّكْلَ بِالْإِصْبَع.')
    : mode === 'digits' ? text('Write the number with your finger.', 'Écris le chiffre avec ton doigt.', 'نَكْتُبُ الرَّقْمَ بِالْإِصْبَع.')
    : text('Write the letter with your finger.', 'Écris la lettre avec ton doigt.', 'نَكْتُبُ الْحَرْفَ بِالْإِصْبَع.'),
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text(
        'On paths: who goes and where to, two by two. With letters: a picture pops up when its name begins with the letter.',
        'Sur les chemins : qui part et où, deux par deux. Avec les lettres : une image apparaît quand son nom commence par la lettre.',
        'في الطرق: من يذهب وإلى أين، صورتان معًا. مع الحروف: تظهر صورة يبدأ اسمها بالحرف.',
      ),
      kinds: ['object', 'animal', 'character', 'flag', 'symbol'],
      min: 0,
      max: 80,
      needs: ({ mode }) => (mode === 'lines' || mode === 'letters' ? 0 : null),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('What children trace', 'Ce que les enfants tracent', 'ما يتتبعه الأطفال'),
      options: [
        { value: 'lines', label: text('Paths', 'Des chemins', 'طرق') },
        { value: 'shapes', label: text('Shapes', 'Des formes', 'أشكال') },
        { value: 'letters', label: text('Letters', 'Des lettres', 'حروف') },
        { value: 'digits', label: text('Numbers', 'Des chiffres', 'أرقام') },
      ],
      get: (config) => config.mode,
      set: (config, mode) => ({ ...config, mode: mode as TraceConfig['mode'] }),
    },
    {
      id: 'letterCase',
      type: 'choice',
      label: text('English and French letters', 'Lettres françaises et anglaises', 'الحروف الإنكليزية والفرنسية'),
      visible: ({ mode }) => mode === 'letters',
      options: [
        { value: 'small', label: text('Small letters', 'Minuscules', 'حروف صغيرة') },
        { value: 'capitals', label: text('Capital letters', 'Majuscules', 'حروف كبيرة') },
        { value: 'both', label: text('Both', 'Les deux', 'كلتاهما') },
      ],
      get: (config) => config.letterCase,
      set: (config, letterCase) => ({ ...config, letterCase: letterCase as TraceConfig['letterCase'] }),
    },
    {
      id: 'latin',
      type: 'multi',
      label: text('Which letters in English and French', 'Quelles lettres en français et en anglais', 'الحروف في الإنكليزية والفرنسية'),
      help: ALL,
      visible: ({ mode }) => mode === 'letters',
      options: options([...LETTERS].sort(), (letter) => letter),
      get: (config) => config.latin,
      set: (config, latin) => ({ ...config, latin }),
    },
    {
      id: 'accents',
      type: 'toggle',
      label: text('Also é, è, à and ç in French', 'Aussi é, è, à et ç', 'أيضًا é وè وà وç في الفرنسية'),
      visible: ({ mode, letterCase }) => mode === 'letters' && letterCase !== 'capitals',
      get: (config) => config.accents,
      set: (config, accents) => ({ ...config, accents }),
    },
    {
      id: 'arabic',
      type: 'multi',
      label: text('Which letters in Arabic', 'Quelles lettres en arabe', 'الحروف في العربية'),
      help: ALL,
      visible: ({ mode }) => mode === 'letters',
      options: options(ARABIC, (letter) => ARABIC_SIGNS[letter]),
      get: (config) => config.arabic,
      set: (config, arabic) => ({ ...config, arabic: arabic as ArabicLetter[] }),
    },
    {
      id: 'forms',
      type: 'toggle',
      level: true,
      label: text('Arabic letters also as inside a word', 'Lettres arabes aussi comme dans un mot', 'الحروف العربية أيضًا كما في الكلمة'),
      help: text('At the beginning, in the middle and at the end.', 'Au début, au milieu et à la fin.', 'في أول الكلمة ووسطها وآخرها.'),
      visible: ({ mode }) => mode === 'letters',
      get: (config, level) => config.levels[level].forms,
      set: (config, forms, level) => setLevel(config, level, { forms }),
    },
    {
      id: 'digits',
      type: 'multi',
      label: text('Which numbers', 'Quels chiffres', 'الأرقام'),
      help: ALL,
      visible: ({ mode }) => mode === 'digits',
      options: options(DIGITS, (digit) => digit),
      get: (config) => config.digits,
      set: (config, digits) => ({ ...config, digits }),
    },
    {
      id: 'shapes',
      type: 'multi',
      label: text('Which shapes', 'Quelles formes', 'الأشكال'),
      help: text('None chosen means that they fit the level.', 'Sans choix de votre part, elles suivent le niveau.', 'إن لم تختر شيئًا ناسبت المستوى.'),
      visible: ({ mode }) => mode === 'shapes',
      options: [
        { value: 'circle', label: text('Circle', 'Cercle', 'دائرة') },
        { value: 'square', label: text('Square', 'Carré', 'مربع') },
        { value: 'triangle', label: text('Triangle', 'Triangle', 'مثلث') },
        { value: 'rectangle', label: text('Rectangle', 'Rectangle', 'مستطيل') },
        { value: 'heart', label: text('Heart', 'Cœur', 'قلب') },
        { value: 'star', label: text('Star', 'Étoile', 'نجمة') },
        { value: 'house', label: text('House', 'Maison', 'بيت') },
        { value: 'spiral', label: text('Spiral', 'Spirale', 'شكل حلزوني') },
      ],
      get: (config) => config.shapes,
      set: (config, shapes) => ({ ...config, shapes: shapes as TraceConfig['shapes'] }),
    },
    {
      id: 'lines',
      type: 'multi',
      label: text('Which paths', 'Quels chemins', 'الطرق'),
      help: text('None chosen means that they fit the level.', 'Sans choix de votre part, ils suivent le niveau.', 'إن لم تختر شيئًا ناسبت المستوى.'),
      visible: ({ mode }) => mode === 'lines',
      options: [
        { value: 'straight', label: text('Straight', 'Tout droit', 'مستقيم') },
        { value: 'slope', label: text('Uphill', 'En montée', 'صاعد') },
        { value: 'hill', label: text('Hill', 'Colline', 'تلة') },
        { value: 'wave', label: text('Wave', 'Vague', 'موجة') },
        { value: 'waves', label: text('Waves', 'Vagues', 'أمواج') },
        { value: 'zigzag', label: text('Zigzag', 'Zigzag', 'متعرج') },
        { value: 'stairs', label: text('Stairs', 'Escalier', 'درج') },
        { value: 'loop', label: text('Loop', 'Boucle', 'حلقة') },
        { value: 'bounce', label: text('Bouncing ball', 'Balle qui rebondit', 'كرة قافزة') },
        { value: 'loops', label: text('Loops', 'Boucles', 'حلقات') },
        { value: 'castle', label: text('Castle wall', 'Muraille', 'سور القلعة') },
        { value: 'spiral', label: text('Spiral', 'Spirale', 'حلزون') },
      ],
      get: (config) => config.lines,
      set: (config, lines) => ({ ...config, lines: lines as TraceConfig['lines'] }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 20,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: (config) =>
    config.mode === 'lines' && config.items.length % 2 === 1
      ? [{
          level: 'warning', slotId: 'items',
          message: text(
            'The last picture has no partner. Each path needs somebody who goes and a place to go to.',
            'La dernière image est seule. Chaque chemin demande un voyageur et un but.',
            'الصورة الأخيرة بلا رفيق. يحتاج كل طريق إلى من يسير فيه وإلى مكان يصل إليه.',
          ),
        }]
      : [],

  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const signs = signsOf(config, ctx);
    const rounds = rules.rounds ?? forLevel(config.levels, difficulty).rounds;
    const drawn = targetsFor(rng, signs, rounds, rules.shuffle);
    // Chance decides which signs come, and then the easy ones go first.
    if (rules.shuffle && rounds <= signs.length) drawn.sort((a, b) => signs.indexOf(a) - signs.indexOf(b));

    const pictures = available(config.items, ctx);
    if (config.mode === 'lines') {
      const isThere = new Set(pictures.map(({ id }) => id));
      const pairs = pairsOf(config.items).filter((pair) => pair.every((id) => isThere.has(id)));
      const travellers = targetsFor(rng, pairs, rounds, rules.shuffle);
      return drawn.map((sign, i) => ({ ...sign, pictureIds: travellers[i] ?? [] }));
    }
    const named = config.mode === 'letters' ? rng.shuffle(allNamed(pictures, lang)) : [];
    // Something else begins with the same letter when it comes again.
    const shown = new Set<string>();
    return drawn.map((sign) => {
      const fitting = named.filter((picture) => beginsWith(picture, sign, lang));
      const picture = fitting.find(({ id }) => !shown.has(id)) ?? fitting[0];
      if (picture) shown.add(picture.id);
      return { ...sign, pictureIds: picture ? [picture.id] : [] };
    });
  },

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const make = (preset: Record<string, unknown>, chosen = pictures) => trace.createConfig({ resources: chosen, catalog, preset }) as unknown as Record<string, unknown>;
    const named = allNamed(pictures, lang).filter((picture) => letterOf(picture, lang));
    const letters = (lang: Lang) => [...new Set(named.flatMap((picture) => letterOf(picture, lang) ?? []))];
    const pairs = pictures.slice(0, pictures.length - (pictures.length % 2));
    return {
      ideas: [
        ...(named.length > 0
          ? [{
              id: 'trace:first-letters', templateId: 'trace-letters', engineId: 'trace' as const,
              title: text('Write the first letter', 'Écris la première lettre', 'لِنَكْتُبِ الْحَرْفَ الْأَوَّل'),
              reason: text('Children write the letters with which these names begin.', 'Les enfants écrivent les lettres par lesquelles ces noms commencent.', 'يكتب الأطفال الحروف التي تبدأ بها هذه الأسماء.'),
              config: make({ mode: 'letters', latin: letters(lang === 'ar' ? 'en' : lang), arabic: letters('ar') }, named), score: 0.55,
            }]
          : []),
        ...(pairs.length > 0
          ? [{
              id: 'trace:paths', templateId: 'follow-the-path', engineId: 'trace' as const,
              title: text('Follow the path', 'Suis le chemin', 'لِنَتْبَعِ الطَّرِيق'),
              reason: text('One picture walks to the next one.', 'Une image rejoint la suivante.', 'تسير صورة إلى الصورة التالية.'),
              config: make({ mode: 'lines' }, pairs), score: 0.45,
            }]
          : []),
      ],
      missing: [],
    };
  },
};
