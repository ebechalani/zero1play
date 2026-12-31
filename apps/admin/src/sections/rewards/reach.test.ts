import { describe, expect, it } from 'vitest';
import { starterItems } from '@zero1/content';
import { LANGS, rewardProgress, type AdminItem, type FileRef, type ItemKind, type Lang, type RewardRule } from '@zero1/core';
import { catalog, play, profile } from '@zero1/core/progress/fixtures.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { isGiven, mostOf, obstacleOf, troubleOf, type Content } from './reach.ts';

type Game = AdminItem<'activity'>;
const item = (status: string, data: object, inCore = true) => ({ status, inCore, data }) as unknown;
const game = (worldId: string, { status = 'published', inCore = true, languages = ['en', 'fr', 'ar'] as Lang[], mastery = false, rewardId = null as string | null, scoring = 'stars', skills = [] as string[] } = {}) =>
  item(status, { worldId, languages, engine: { id: 'memory' }, mastery, rewardId, rules: { scoring }, skills }, inCore) as Game;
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
  skills: [],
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
  it('knows that some games only give one star, which is not enough for a challenge', () => {
    const calm = { ...content, activities: [game('sea'), game('sea', { mastery: true, scoring: 'none' })] };
    expect(mostOf({ kind: 'stars', count: 1 }, calm)).toBe(4);
    expect(troubleOf({ kind: 'mastery', count: 1, worldId: 'sea' }, calm)).toMatchObject({ why: 'tooMany', most: 0 });
  });
  it('calls a reward lost only when nobody can win it', () => {
    const obstacle = (rule: RewardRule, more: Partial<Content> = {}) => obstacleOf({ id: 'bed', rule }, { ...content, ...more })?.why ?? null;
    const [wood, desert]: RewardRule[] = [{ kind: 'mastery', count: 1, worldId: 'wood' }, { kind: 'activities', count: 1, worldId: 'desert' }];
    // Skills that are mastered stand in for the challenge.
    expect(obstacle(wood)).toBe('noChallenge');
    const skill = (id: string, worldId: string) => ({ id, ...(item('published', { id, worldId }) as object) }) as AdminItem<'skill'>;
    const practised = { activities: [game('wood', { skills: ['climb'] })], skills: [skill('swim', 'sea'), skill('climb', 'wood')] };
    expect(obstacle(wood, practised)).toBeNull();
    expect(obstacle(wood, { ...practised, skills: [skill('swim', 'sea'), skill('sing', 'wood')] })).toBe('noChallenge');
    // The list of all games has those of a world that is off the map.
    expect(obstacle(desert)).toBe('notOnMap');
    expect(obstacle(desert, { activities: [game('desert')] })).toBeNull();
    expect(trouble(desert)).toEqual({ why: 'notOnMap' });

    // The app counts them as well, for a goal that asks for several worlds.
    expect(obstacle({ kind: 'worlds', count: 3 })).toBe('tooMany');
    expect(obstacle({ kind: 'worlds', count: 3 }, { activities: [...content.activities, game('desert')] })).toBeNull();

    expect(obstacle({ kind: 'activities', count: 1, worldId: 'atlantis' })).toBe('worldGone');
    expect(obstacle({ kind: 'activities', count: 4, worldId: 'sea' })).toBeNull();
    expect(obstacleOf({ id: 'rug', rule: { kind: 'worlds', count: 3 } }, content)).toBeNull();
  });
  it('knows what is handed over anyway', () => {
    expect(['rug', 'rocket', 'lamp', 'bed'].map((id) => isGiven(id, content))).toEqual([true, true, false, false]);
  });
});

describe('with everything there is today', () => {
  const file = { hash: 'a'.repeat(64), mime: 'image/png', bytes: 10 } as FileRef;
  /** Has every file that is asked for. */
  const files = new (class extends Map<string, FileRef> {
    get = () => file;
  })();
  const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
  const of = <K extends ItemKind>(kind: K) => items.filter((one) => one.kind === kind) as unknown as AdminItem<K>[];
  const today = { activities: of('activity'), worlds: of('world'), missions: of('mission'), skills: of('skill') };

  it('has nothing to say against the rewards', () => {
    expect(of('reward').filter(({ data }) => troubleOf(data.rule, today)).map(({ id }) => id)).toEqual([]);
  });

  it('counts like the app does for a child who plays everything well, again and again', () => {
    /** As far as the app says that such a child has come. */
    const reached = (rule: RewardRule, { activities, worlds, skills }: typeof today) => {
      const ready = activities.filter(({ inCore }) => inCore).map(({ data }) => data);
      const surprises = worlds.filter(({ data }) => data.enabled).flatMap(({ data }) => data.surprises.map(({ id }) => id));
      const facts = { profile: profile({ surprises }), catalog: catalog({ skills: skills.map(({ data }) => data) }), missionsDone: [], activities: ready };
      return Math.min(
        ...LANGS.map((lang) => {
          const attempts = ready.filter(({ languages }) => languages.includes(lang)).flatMap((one) => [5, 4, 3, 2, 1].map((ago) => play(one, { ago })));
          return rewardProgress({ id: 'r', rule: { ...rule, count: 9999 } as RewardRule }, { ...facts, attempts }).have;
        }),
      );
    };
    const { worldId } = today.activities.find(({ data }) => data.mastery)!.data;
    const change = (id: string | null, more: object) => ({ ...today, activities: today.activities.map((one) => (one.data.worldId === id && one.data.mastery ? { ...one, data: { ...one.data, ...more } } : one)) });
    const offTheMap = { ...today, worlds: today.worlds.map((one) => (one.id === worldId ? { ...one, data: { ...one.data, enabled: false } } : one)) };
    const cases: (typeof today)[] = [today, change(worldId, { mastery: false }), change(worldId, { rules: { ...today.activities[0].data.rules, scoring: 'none' } }), offTheMap];
    for (const content of cases) {
      for (const rule of [
        { kind: 'stars', count: 1 }, { kind: 'activities', count: 1 }, { kind: 'activities', count: 1, worldId }, { kind: 'activities', count: 1, engineId: 'memory' },
        { kind: 'worlds', count: 1 }, { kind: 'mastery', count: 1 }, { kind: 'mastery', count: 1, worldId }, { kind: 'surprises', count: 1 },
      ] satisfies RewardRule[]) expect(mostOf(rule, content), JSON.stringify(rule)).toBe(reached(rule, content));
    }
  });
});
