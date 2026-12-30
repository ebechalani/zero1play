import { describe, expect, it } from 'vitest';
import { starterItems } from '@zero1/content';
import type { AdminItem, FileRef, ItemKind, Lang, RewardRule } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { isGiven, mostOf, troubleOf, type Content } from './reach.ts';

type Game = AdminItem<'activity'>;
const item = (status: string, data: object, inCore = true) => ({ status, inCore, data }) as unknown;
const game = (worldId: string, { status = 'published', inCore = true, languages = ['en', 'fr', 'ar'] as Lang[], mastery = false, rewardId = null as string | null } = {}) =>
  item(status, { worldId, languages, engine: { id: 'memory' }, mastery, rewardId }, inCore) as Game;
const world = (id: string, finds = 2, enabled = true) => ({ id, ...(item('published', { id, enabled, surprises: Array(finds).fill({}) }) as object) }) as AdminItem<'world'>;
const story = (id: string, status = 'published', rewardId: string | null = null) => ({ id, ...(item(status, { scenes: [{ type: 'ending', rewardId }] }) as object) }) as AdminItem<'mission'>;

const content: Content = {
  activities: [
    game('sea'), game('sea'), game('sea', { mastery: true }),
    game('wood'), game('wood', { status: 'draft' }), game('wood', { languages: ['en', 'fr'] }),
    game('sea', { inCore: false, rewardId: 'rug' }),
  ],
  worlds: [world('sea'), world('wood', 3), world('desert', 4, false)],
  missions: [story('ship', 'published', 'rocket'), story('later', 'draft', 'lamp')],
};
const trouble = (rule: RewardRule) => troubleOf(rule, content);

describe('whether children can reach a goal', () => {
  it('finds nothing wrong with what they can reach', () => {
    for (const rule of [
      { kind: 'welcome' }, { kind: 'stars', count: 12 }, { kind: 'activities', count: 3, worldId: 'sea' }, { kind: 'worlds', count: 2 },
      { kind: 'mastery', count: 1, worldId: 'sea' }, { kind: 'improvement', count: 500 }, { kind: 'surprises', count: 5 }, { kind: 'mission', missionId: 'ship' },
    ] satisfies RewardRule[]) expect(trouble(rule), rule.kind).toBeNull();
  });
  it('tells when there is not enough of something', () => {
    expect(trouble({ kind: 'worlds', count: 3 })).toEqual({ why: 'tooMany', most: 2, langs: ['en', 'fr', 'ar'] });
    expect(trouble({ kind: 'surprises', count: 6 })).toMatchObject({ why: 'tooMany', most: 5 });
    expect(trouble({ kind: 'activities', count: 1, engineId: 'sorting' })).toMatchObject({ why: 'tooMany', most: 0 });
  });
  it('knows that a language may have fewer games', () => {
    expect(trouble({ kind: 'activities', count: 2, worldId: 'wood' })).toEqual({ why: 'tooMany', most: 1, langs: ['ar'] });
  });
  it('knows what only comes with packs', () => {
    expect(trouble({ kind: 'activities', count: 4, worldId: 'sea' })).toEqual({ why: 'onlyPacks', most: 3, langs: ['en', 'fr', 'ar'] });
  });
  it('looks for the world, its challenge and the story', () => {
    expect(trouble({ kind: 'activities', count: 1, worldId: 'atlantis' })).toEqual({ why: 'worldGone' });
    expect(trouble({ kind: 'mastery', count: 1, worldId: 'desert' })).toEqual({ why: 'notOnMap' });
    expect(trouble({ kind: 'mastery', count: 1, worldId: 'wood' })).toEqual({ why: 'noChallenge' });
    expect(trouble({ kind: 'mission', missionId: 'later' })).toEqual({ why: 'notReady' });
    expect(trouble({ kind: 'mission', missionId: 'gone' })).toEqual({ why: 'storyGone' });
  });
  it('says how far everybody can get', () => {
    expect(mostOf({ kind: 'stars', count: 1 }, content)).toBe(12);
    expect(mostOf({ kind: 'activities', count: 1, worldId: 'sea' }, content)).toBe(3);
    expect(mostOf({ kind: 'perseverance', count: 1 }, content)).toBeNull();
  });
  it('knows what is handed over anyway', () => {
    expect(['rug', 'rocket', 'lamp', 'bed'].map((id) => isGiven(id, content))).toEqual([true, true, false, false]);
  });
});

it('has nothing to say against the rewards of today', () => {
  const file = { hash: 'a'.repeat(64), mime: 'image/png', bytes: 10 } as FileRef;
  /** Has every file that is asked for. */
  const files = new (class extends Map<string, FileRef> {
    get = () => file;
  })();
  const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
  const of = <K extends ItemKind>(kind: K) => items.filter((one) => one.kind === kind) as unknown as AdminItem<K>[];
  const today = { activities: of('activity'), worlds: of('world'), missions: of('mission') };
  expect(of('reward').filter(({ data }) => troubleOf(data.rule, today)).map(({ id }) => id)).toEqual([]);
});
