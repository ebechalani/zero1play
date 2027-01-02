import { firstLetter, forLevel, pickText, searchKey, type ConfigIssue, type Difficulty, type EngineLogic, type Lang, type LocalizedText, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, isPicture, targetsFor, text } from '../kit/pictures.ts';
import { SETTINGS } from './settings.ts';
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

const GUIDED: Record<TraceConfig['mode'], LocalizedText> = {
  lines: text('Follow the path with your finger!', 'Suis le chemin avec ton doigt !', 'لِنَتْبَعِ الطَّرِيقَ بِالْإِصْبَع!'),
  shapes: text('Draw the shape with your finger.', 'Trace la forme avec ton doigt.', 'نَرْسُمُ الشَّكْلَ بِالْإِصْبَع.'),
  digits: text('Write the number with your finger.', 'Écris le chiffre avec ton doigt.', 'نَكْتُبُ الرَّقْمَ بِالْإِصْبَع.'),
  letters: text('Write the letter with your finger.', 'Écris la lettre avec ton doigt.', 'نَكْتُبُ الْحَرْفَ بِالْإِصْبَع.'),
};
/** At the third level there is no groove, only a small model beside an empty sheet. */
const ALONE: typeof GUIDED = {
  ...GUIDED,
  shapes: text('Look at the shape and draw it yourself.', 'Dessine la forme comme sur le modèle.', 'نَنْظُرُ إِلَى الشَّكْلِ ثُمَّ نَرْسُمُهُ وَحْدَنَا.'),
  digits: text('Look at the number and write it yourself.', 'Écris le chiffre comme sur le modèle.', 'نَنْظُرُ إِلَى الرَّقْمِ ثُمَّ نَكْتُبُهُ وَحْدَنَا.'),
  letters: text('Look at the letter and write it yourself.', 'Écris la lettre comme sur le modèle.', 'نَنْظُرُ إِلَى الْحَرْفِ ثُمَّ نَكْتُبُهُ وَحْدَنَا.'),
};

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
  instructions: ({ mode }, difficulty) => (mode !== 'lines' && difficulty === 3 ? ALONE : GUIDED)[mode],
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
  settings: SETTINGS,

  validate: (config, ctx) => {
    const warn = (...message: Parameters<typeof text>): ConfigIssue => ({ level: 'warning', slotId: 'items', message: text(...message) });
    if (config.mode === 'lines' && config.items.length % 2 === 1) {
      return [warn(
        'The last picture has no partner. Each path needs somebody who goes and a place to go to.',
        'La dernière image est seule. Chaque chemin demande un voyageur et un but.',
        'الصورة الأخيرة بلا رفيق. يحتاج كل طريق إلى من يسير فيه وإلى مكان يصل إليه.',
      )];
    }
    const named = config.mode === 'letters' ? allNamed(available(config.items, ctx), ctx.lang) : [];
    if (named.length > 0 && !signsOf(config, ctx).some((sign) => named.some((picture) => beginsWith(picture, sign, ctx.lang)))) {
      return [warn(
        'No name of these pictures begins with a chosen letter, so none of them will appear.',
        'Aucun nom de ces images ne commence par une lettre choisie : elles n’apparaîtront pas.',
        'لا يبدأ اسم أي من هذه الصور بحرف مختار، فلن تظهر أي منها.',
      )];
    }
    return [];
  },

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
