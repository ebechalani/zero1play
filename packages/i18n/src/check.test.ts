import { describe, expect, it } from 'vitest';
import { isForChildren, phraseProblems } from './check.ts';

const phrase = (changes: object) => ({ id: 'x', en: 'Play {game}!', fr: 'Joue à {game} !', ar: 'لِنَلْعَبْ {game}!', ...changes });

describe('a text in three languages', () => {
  it('has nothing to complain about when it is well written', () => {
    expect(phraseProblems(phrase({}))).toEqual([]);
    expect(phraseProblems(phrase({ ar: 'العب {game}' }))).toEqual([]);
    expect(phraseProblems(phrase({ en: ', ', fr: ', ', ar: '، ' }))).toEqual([]);
  });

  it.each([
    [{ fr: ' ' }, 'fr: missing'],
    [{ en: 'Play  {game}' }, 'en: a space too many'],
    [{ en: 'Play {game} 🎉' }, 'en: an emoji'],
    [{ ar: 'لِنَلْعَبْ' }, 'ar: has nothing to fill in, but English has {game}'],
    [{ fr: 'Joue à {game}!' }, 'fr: no space before a sign'],
    [{ ar: 'لِنَلْعَبْ {game}, هَيَّا' }, 'ar: a sign that is not Arabic'],
    [{ ar: 'لِنَلْعَبْ مَعًا لعبة {game}' }, 'ar: vowel marks are missing in لعبة'],
    [{ ar: 'اِلْعَبْ {game}!' }, 'ar: speaks to one boy in اِلْعَبْ, but "we" speaks to every child'],
  ])('%j', (changes, problem) => {
    expect(phraseProblems(phrase(changes))).toContain(problem);
  });

  it('may lack a form that a language does not have, and may write a number as a word', () => {
    expect(phraseProblems({ id: 'x.two', form: 'two', en: '', fr: '', ar: 'نَجْمَتَانِ' })).toEqual([]);
    expect(phraseProblems({ id: 'x.one', form: 'one', en: '{count} star', fr: '{count} étoile', ar: 'نَجْمَةٌ وَاحِدَةٌ' })).toEqual([]);
  });
});

it('tells texts for children from texts for grown-ups', () => {
  expect(isForChildren('أَهْلًا وَسَهْلًا!')).toBe(true);
  // One mark, so that nobody reads "he deleted".
  expect(isForChildren('حُذف الرمز')).toBe(false);
  expect(isForChildren('مثلًا')).toBe(false);
});
