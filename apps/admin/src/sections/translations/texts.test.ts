import { describe, expect, it } from 'vitest';
import type { AdminItem, LocalizedText } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import phrases from './app-phrases.ts';
import { createFinder, EVERYTHING, ownText, textsOf } from './texts.ts';

const phrase = (id: string, en: string, fr: string, ar: string, form?: Phrase['form']): Phrase => ({ id, en, fr, ar, form });
const some = [
  phrase('ui.kids.play', 'Play', 'Jouer', 'اِلْعَبْ'),
  phrase('app.home.players', 'Players', 'Joueurs', 'اللَّاعِبُون'),
  phrase('app.earn.stars.one', '{count} star', '{count} étoile', 'نَجْمَة', 'one'),
  phrase('app.earn.stars.other', '{count} stars', '{count} étoiles', '{count} نَجْمَة', 'other'),
  phrase('app.home.play', 'Play now', 'Joue', 'هَيَّا نَلْعَبْ'),
];

describe('the texts of the app', () => {
  it('stand in the order of the places, the forms of one text together', () => {
    expect(textsOf(some).map(({ id, place, phrases: forms }) => [id, place.id, forms.length])).toEqual([
      ['app.home.players', 'home', 1],
      ['app.home.play', 'home', 1],
      ['ui.kids.play', 'playing', 1],
      ['app.earn.stars', 'earning', 2],
    ]);
  });

  it('are all there, each of them once', () => {
    const texts = textsOf(phrases);
    expect(new Set(texts.map(({ id }) => id)).size).toBe(texts.length);
    expect(texts.flatMap((text) => text.phrases).length).toBe(phrases.length);
  });
});

describe('looking up a text', () => {
  const own: Record<string, LocalizedText> = { 'app.home.play': { fr: 'En avant' } };
  const find = createFinder(textsOf(some));
  const found = (search: Partial<typeof EVERYTHING>) => find({ ...EVERYTHING, ...search }, (id) => own[id] ?? {}).map(({ id }) => id);

  it('finds it in every language, with or without accents and vowel marks', () => {
    expect(found({ words: 'etoiles' })).toEqual(['app.earn.stars']);
    expect(found({ words: 'اللاعبون' })).toEqual(['app.home.players']);
    expect(found({ words: 'now play' })).toEqual(['app.home.play']);
  });

  it('shows first what says exactly this', () => {
    expect(found({ words: 'play' })).toEqual(['ui.kids.play', 'app.home.players', 'app.home.play']);
  });

  it('finds what was written in its place, and still what the app says', () => {
    expect(found({ words: 'avant' })).toEqual(['app.home.play']);
    expect(found({ words: 'joue' })).toEqual(['app.home.play', 'app.home.players', 'ui.kids.play']);
  });

  it('keeps to one place, or to what was changed', () => {
    expect(found({ place: 'home' })).toEqual(['app.home.players', 'app.home.play']);
    expect(found({ onlyOwn: true })).toEqual(['app.home.play']);
    expect(found({ onlyOwn: true, place: 'playing' })).toEqual([]);
  });
});

it('takes a wording that was put back for none', () => {
  const item = { status: 'published', data: { id: 'x', text: { en: 'Go' } } } as AdminItem<'translation'>;
  expect(ownText(item)).toEqual({ en: 'Go' });
  expect(ownText({ ...item, status: 'hidden' })).toEqual({});
  expect(ownText(undefined)).toEqual({});
});
