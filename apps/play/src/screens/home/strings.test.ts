import { describe, expect, it } from 'vitest';
import { LANGS, stripTashkeel } from '@zero1/core';
import { unvowelledWords, type Phrase } from '@zero1/i18n';
import { K, S } from './strings.ts';

const list = (phrases: Record<string, Phrase>) => Object.entries(phrases);

describe('words of the home screen', () => {
  it.each([...list(K), ...list(S)])('%s is there in three languages, with proper apostrophes', (_, phrase) => {
    for (const lang of LANGS) expect(phrase[lang].trim()).not.toBe('');
    expect(`${phrase.en}${phrase.fr}`).not.toContain("'");
  });

  it.each(list(K))('%s: a child finds every vowel mark', (_, phrase) => {
    expect(unvowelledWords(phrase.ar)).toEqual([]);
  });

  it.each(list(S))('%s: a grown-up reads without vowel marks', (_, phrase) => {
    expect(phrase.ar).toBe(stripTashkeel(phrase.ar));
  });
});
