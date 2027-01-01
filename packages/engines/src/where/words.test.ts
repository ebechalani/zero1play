import { fillText, LANGS, pickText, stripTashkeel, type Lang, type Resource } from '@zero1/core';
import { CORE_RESOURCES } from '@zero1/content/resources/index.ts';
import type { Locale } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { MARK_IDS, PAIRS, PEOPLE, placesOf, type World } from './places.ts';
import { definiteArabic, definiteObject, kindOf, objectArabic, questionFor, theArabic, wishFor, wordsFor } from './words.ts';

const sayIn = (lang: Lang): Locale['t'] => ((text: Parameters<Locale['t']>[0], values?: Record<string, string | number>) => fillText(typeof text === 'string' ? text : pickText(text as never, lang), values ?? {})) as Locale['t'];
const seed = (id: string) => CORE_RESOURCES.find((one) => one.id === id) as unknown as Resource;
const WORLDS: World[] = [
  ...MARK_IDS.map((id): World => ({ marks: [id], person: null, flip: false, tint: 0 })),
  ...PAIRS.map((marks): World => ({ marks: [...marks], person: null, flip: false, tint: 0 })),
  ...PEOPLE.flatMap((id): World[] => [{ marks: [], person: { id, seen: 'front' }, flip: false, tint: 0 }, { marks: ['chair', 'chair'], person: { id, seen: 'back' }, flip: false, tint: 0 }]),
];

describe('where: the words', () => {
  it.each(LANGS)('%s: every place has words of its own', (lang) => {
    for (const world of WORLDS) {
      const places = placesOf(world).filter((id) => !id.endsWith(':other'));
      const words = places.map((id) => wordsFor(world, id, sayIn(lang)));
      expect(words.every((text) => text.length > 3 && !/[{}]|undefined/.test(text))).toBe(true);
      // Also without the vowel marks, as many adults read Arabic.
      expect(new Set(words.map(stripTashkeel)).size).toBe(words.length);
    }
  });
  it('joins two places in Arabic with the right cases', () => {
    const say = sayIn('ar');
    expect(wordsFor({ marks: ['table', 'box'], person: null, flip: false, tint: 0 }, 'me:between', say)).toBe('بَيْنَ الطَّاوِلَةِ وَالصُّنْدُوق');
    expect(wordsFor({ marks: ['chair', 'chair'], person: { id: 'robot', seen: 'back' }, flip: false, tint: 0 }, '0:on:left', say)).toBe('عَلَى الْكُرْسِيّ، عَنْ يَسَارِ الرُّوبُوت');
  });

  it('gives an Arabic word its article', () => {
    expect(theArabic('قِطَّة')).toBe('الْقِطَّة');
    expect(theArabic('شَمْس')).toBe('الشَّمْس');
    expect(theArabic('دُبّ')).toBe('الدُّبّ');
    expect(objectArabic('كُرَة')).toBe('الْكُرَةَ');
    expect(objectArabic('كِتَاب')).toBe('الْكِتَابَ');
    // Two words, no vowel marks, or an article already: nobody can be sure.
    for (const name of ['سَيَّارَةُ إِسْعَاف', 'قطة', 'الْقَمَر', 'cat']) expect(theArabic(name)).toBeNull();
  });

  it('asks in a way that is right without knowing the gender', () => {
    const question = (id: string, lang: Lang) => questionFor(seed(id), lang, sayIn(lang));
    expect(question('cat', 'en')).toBe('Where is the cat?');
    expect(question('cat', 'fr')).toBe('Où est notre chat ?');
    expect(question('cat', 'ar')).toBe('أَيْنَ الْقِطَّة؟');
    expect(question('scissors', 'fr')).toBe('Où sont nos ciseaux ?');
    const world: World = { marks: ['table'], person: null, flip: false, tint: 0 };
    expect(wishFor(seed('ball'), world, '0:under', 'fr', sayIn('fr'))).toBe('Mets notre balle sous la table.');
    expect(wishFor(seed('ball'), world, '0:under', 'ar', sayIn('ar'))).toBe('نَضَعُ الْكُرَةَ تَحْتَ الطَّاوِلَة.');
  });
  it('puts the article on the second of two Arabic words that belong together', () => {
    expect(questionFor(seed('pencil'), 'ar', sayIn('ar'))).toBe('أَيْنَ قَلَمُ الرَّصَاص؟');
    const world: World = { marks: ['bed'], person: null, flip: false, tint: 0 };
    expect(wishFor(seed('backpack'), world, '0:under', 'ar', sayIn('ar'))).toBe('نَضَعُ حَقِيبَةَ الظَّهْرِ تَحْتَ السَّرِير.');
    expect(definiteObject('مِصْبَاحُ طَاوِلَة')).toBe('مِصْبَاحَ الطَّاوِلَةِ');
    // Names, sentences, and words with a quality stay as they are.
    for (const name of ['قَوْسُ قُزَح', 'بُرْجُ إِيفِل', 'إِشَارَةُ قِفْ', 'حِمَارٌ وَحْشِيّ', 'كَوْكَبُ الْأَرْض', 'مُجَسَّمُ الْكُرَةِ الْأَرْضِيَّة']) expect(definiteArabic(name)).toBeNull();
  });
  it('falls back to a form that fits every name', () => {
    const own = { kind: 'object', name: { en: 'Grandma’s hat', fr: 'le chapeau de mamie', ar: 'قُبَّعَةُ جَدَّتِي' } } as Resource;
    expect(kindOf(own, 'en')).toBe('plain');
    expect(questionFor(own, 'fr', sayIn('fr'))).toBe('le chapeau de mamie : c’est où ?');
    expect(questionFor({ ...own, kind: 'character', name: { en: 'Zero', fr: 'Zéro', ar: 'زِيرُو' } }, 'en', sayIn('en'))).toBe('Where is Zero?');
  });
});
