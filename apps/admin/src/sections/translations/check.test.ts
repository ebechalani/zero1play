import { describe, expect, it } from 'vitest';
import { LANGS } from '@zero1/core';
import { phraseProblems, type Phrase } from '@zero1/i18n';
import phrases from './app-phrases.ts';
import { bareWords, canBeSaved, gapsOf, hintsOf, isSame, tidy } from './check.ts';

const phrase: Phrase = { id: 'x', en: 'Hello, {name}!', fr: 'Bonjour, {name} !', ar: 'مَرْحَبًا يَا {name}!' };
const form = (name: Phrase['form'], text = '{count} stars'): Phrase => ({ id: `x.${name}`, en: text, fr: text, ar: text, form: name });

describe('what must stay in a text', () => {
  it('misses the parts that the app fills in', () => {
    expect(gapsOf(phrase, 'en', 'Hi!')).toEqual({ missing: ['{name}'], unknown: [] });
    expect(gapsOf(phrase, 'en', 'Hi {nam}!')).toEqual({ missing: ['{name}'], unknown: ['{nam}'] });
    expect(gapsOf(phrase, 'en', '{name}! {name}!')).toEqual({ missing: [], unknown: [] });
    expect(['', 'Hi, {name}!', 'Hi!'].map((text) => canBeSaved(phrase, 'en', text))).toEqual([true, true, false]);
  });

  it('lets a form for a single number say it as a word', () => {
    expect(canBeSaved(form('one'), 'en', 'one star')).toBe(true);
    expect(canBeSaved(form('two'), 'ar', 'نجمتان')).toBe(true);
    // In French it is there for 0 and for 1.
    expect(canBeSaved(form('one'), 'fr', 'une étoile')).toBe(false);
    expect(canBeSaved(form('other'), 'en', 'some stars')).toBe(false);
    expect(canBeSaved(form('one', 'one star'), 'en', '{count} star')).toBe(true);
  });
});

describe('what is worth a hint', () => {
  it('are signs that do not belong there', () => {
    expect(hintsOf('en', 'Go, go, go!')).toEqual([]);
    expect(hintsOf('en', 'Go 🎉')).toEqual(['emoji']);
    expect(hintsOf('fr', 'Allez!')).toEqual(['space']);
    expect(hintsOf('ar', 'هيا, العب')).toEqual(['sign']);
  });

  it('are missing vowel marks, but only where children read', () => {
    expect(bareWords(phrase, 'ar', 'أهلا يَا {name}!')).toEqual(['أهلا']);
    expect(bareWords({ ...phrase, ar: 'أهلا بكم {name}' }, 'ar', 'أهلا يا {name}')).toEqual([]);
    expect(bareWords(phrase, 'fr', 'Salut {name}')).toEqual([]);
  });

  it('has nothing to say about the texts of the app', () => {
    const complaints = phrases.flatMap((one) =>
      LANGS.filter((lang) => one[lang] && !(canBeSaved(one, lang, one[lang]) && hintsOf(lang, one[lang]).length === 0 && bareWords(one, lang, one[lang]).length === 0)).map((lang) => `${one.id}:${lang}`),
    );
    expect(complaints).toEqual([]);
  });

  it('is as strict as the tests of the app', () => {
    const spoil = [
      (text: string) => text.replace(/\{\w+\}/, ''),
      (text: string) => `${text} {else}`,
      (text: string) => `${text} 🎉`,
      (text: string) => `${text} Oui! Non?`,
      (text: string) => `${text}, نعم؟ حسنا;`,
    ];
    for (const one of phrases.filter((_, index) => index % 7 === 0 && !_.form)) {
      for (const lang of LANGS) {
        for (const change of spoil) {
          const text = tidy(change(one[lang]), one[lang]);
          if (!text) continue;
          const isBad = phraseProblems({ ...one, [lang]: text }).length > 0;
          const isTold = !canBeSaved(one, lang, text) || hintsOf(lang, text).length > 0 || bareWords(one, lang, text).length > 0;
          expect(isTold, `${one.id} ${lang}: ${text}`).toBe(isBad);
        }
      }
    }
  });
});

describe('what is saved', () => {
  it('is one line without spaces too many', () => {
    expect(tidy('  Go \n on\u00A0!  ', 'Go')).toBe('Go on !');
    expect(tidy(' ;', ', ')).toBe('; ');
    expect(tidy('   ', ', ')).toBe('');
  });

  it('is nothing when the app shows the same anyway', () => {
    expect(isSame("Let's go", 'Let’s go', 'en')).toBe(true);
    expect(isSame('Allez\u00A0!', 'Allez !', 'fr')).toBe(true);
    expect(isSame('Go!', 'Go', 'en')).toBe(false);
  });
});
