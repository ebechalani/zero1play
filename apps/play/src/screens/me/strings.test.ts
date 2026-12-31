import { describe, expect, it } from 'vitest';
import { LANGS, stripTashkeel } from '@zero1/core';
import { unvowelledWords, type Phrase } from '@zero1/i18n';
import { K as AVATAR } from './avatar/strings.ts';
import { K as CERTIFICATE } from './certificate/strings.ts';
import { K as PASSPORT } from './passport/strings.ts';
import { S as REPORT, STATES } from './report/strings.ts';
import { K as PICTURES, S as PICTURES_INFO } from './pictures/strings.ts';
import { K as ROOM, S } from './room/strings.ts';
import { K as TROPHIES } from './trophies/strings.ts';

const list = (phrases: Record<string, Phrase>) => Object.entries(phrases);
const forChildren = [ROOM, AVATAR, TROPHIES, PASSPORT, CERTIFICATE, PICTURES].flatMap(list);
const forGrownUps = [S, PICTURES_INFO, REPORT, STATES].flatMap(list);

describe('words of My World', () => {
  it.each([...forChildren, ...forGrownUps])('%s is there in three languages, with proper apostrophes', (_, phrase) => {
    for (const lang of LANGS) expect(phrase[lang].trim()).not.toBe('');
    expect(`${phrase.en}${phrase.fr}`).not.toContain("'");
  });

  it.each(forChildren)('%s: a child finds every vowel mark', (_, phrase) => {
    expect(unvowelledWords(phrase.ar)).toEqual([]);
  });

  it.each([S, PICTURES_INFO].flatMap(list))('%s: a grown-up reads without vowel marks', (_, phrase) => {
    expect(phrase.ar).toBe(stripTashkeel(phrase.ar));
  });
  it.each([REPORT, STATES].flatMap(list))('%s: a report has at most one mark in a word, where the word needs it', (_, phrase) => {
    const marks = (word: string) => word.length - stripTashkeel(word).length;
    expect(phrase.ar.split(' ').filter((word) => marks(word) > 1)).toEqual([]);
  });
});
