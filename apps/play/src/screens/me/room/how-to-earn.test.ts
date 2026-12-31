import { describe, expect, it } from 'vitest';
import type { Catalog, Mission, Reward } from '@zero1/core';
import { pluralForm, translate, type Locale } from '@zero1/i18n';
import { howToEarn, isPossible, type Places } from './how-to-earn.ts';

const text = (en: string) => ({ en, fr: en, ar: en });
const places: Places = {
  worlds: [
    { id: 'code-planet', enabled: true, name: text('Code Planet') },
    { id: 'closed', enabled: false, name: text('Closed') },
  ] as Catalog['worlds'],
  missions: [{ id: 'lost-robot', status: 'published', title: text('The lost robot') }] as Mission[],
};
const ENGLISH = { lang: 'en', tashkeel: true } as const;
const english = {
  t: (phrase, values) => translate(phrase, ENGLISH, values),
  tn: (phrase, count, values) => translate(pluralForm(phrase, count, 'en'), ENGLISH, { n: count, count, ...values }),
} as Pick<Locale, 't' | 'tn'>;
const how = (rule: Reward['rule'], missing = 3) => howToEarn({ rule }, missing, english, places, '/me');

describe('how to get a present', () => {
  it('says one thing to do, and leads there', () => {
    expect(how({ kind: 'stars', count: 40 })).toEqual({ text: 'Collect 3 more stars.', to: '/worlds' });
    expect(how({ kind: 'activities', count: 5, worldId: 'code-planet', engineId: null }, 1)).toEqual({ text: 'Code Planet: play one more new game.', to: '/worlds/code-planet' });
    expect(how({ kind: 'mastery', count: 1, worldId: 'code-planet' })).toEqual({ text: 'Win two stars in the big challenge: Code Planet.', to: '/worlds/code-planet' });
  });

  it('names the kind of game when any world will do, and shows only such games', () => {
    expect(how({ kind: 'activities', count: 5, worldId: null, engineId: 'memory' })).toEqual({ text: 'Memory games: play 3 more new games.', to: '/browse?kind=memory' });
    expect(how({ kind: 'activities', count: 5, worldId: null, engineId: 'unknown' }).text).toBe('Play 3 more new games.');
  });

  it('opens the story, and comes back from it', () => {
    const { text: words, to } = how({ kind: 'mission', missionId: 'lost-robot' });
    expect(words).toContain('The lost robot');
    expect(to).toContain('lost-robot');
    expect(to).toContain(encodeURIComponent('/me'));
  });

  it('is not asked of a child when its world or its story is not here, or has nothing to play', () => {
    const games = ['code-planet', 'closed', null].map((worldId) => ({ worldId }));
    const inWorld = (worldId: string | null, all = games) => isPossible({ rule: { kind: 'activities', count: 5, worldId, engineId: null } }, places, all);
    expect([inWorld(null), inWorld('code-planet'), inWorld('closed'), inWorld('gone')]).toEqual([true, true, false, false]);
    expect([inWorld(null, []), inWorld('code-planet', [])]).toEqual([true, false]);
    expect(['lost-robot', 'gone'].map((missionId) => isPossible({ rule: { kind: 'mission', missionId } }, places, games))).toEqual([true, false]);
    expect(isPossible({ rule: { kind: 'stars', count: 40 } }, places, games)).toBe(true);
  });

  it('never sends a child to something that is closed or gone', () => {
    expect(how({ kind: 'activities', count: 5, worldId: 'closed', engineId: null }, 2)).toEqual({ text: 'Play 2 more new games.', to: '/worlds' });
    expect(how({ kind: 'mission', missionId: 'gone' })).toEqual({ text: 'Help in a story.', to: '/worlds' });
  });
});
