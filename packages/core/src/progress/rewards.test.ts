import { describe, expect, it } from 'vitest';
import { zReward, type Reward, type RewardRule } from '../schema/index.ts';
import { activity, catalog, daysAgo, NOW, play, profile } from './fixtures.ts';
import { newRewards, rewardProgress, type RewardFacts } from './rewards.ts';

const reward = (id: string, rule: RewardRule, changes: Partial<Reward> = {}): Reward =>
  zReward.parse({ id, type: 'badge', name: { en: id }, description: {}, rule, ...changes });
const facts = (changes: Partial<RewardFacts> = {}): RewardFacts => ({ profile: profile(), attempts: [], catalog: catalog(), missionsDone: [], ...changes });
const progress = (rule: RewardRule, changes: Partial<RewardFacts> = {}) => rewardProgress(reward('r', rule), facts(changes));

const numbers = activity('numbers', { worldId: 'kingdom', engine: 'counting', skills: ['count'] });
const letters = activity('letters', { worldId: 'forest' });

describe('presents', () => {
  it('come with what was just finished, whatever their rule says, but never twice', () => {
    const rewards = [reward('lamp', { kind: 'stars', count: 50 }), reward('hidden', { kind: 'stars', count: 50 }, { enabled: false }), reward('hello', { kind: 'welcome' })];
    const given = (gifts: string[], owned: string[] = []) =>
      newRewards(facts({ catalog: catalog({ rewards }), profile: profile({ rewards: owned.map((id) => ({ id, earnedAt: NOW, seen: true })) }), gifts })).map(({ id }) => id);
    expect(given([])).toEqual(['hello']);
    expect(given(['lamp', 'hidden', 'unknown'])).toEqual(['lamp', 'hello']);
    expect(given(['lamp'], ['lamp', 'hello'])).toEqual([]);
  });
});

describe('rewardProgress', () => {
  it('welcomes everybody', () => {
    expect(progress({ kind: 'welcome' })).toEqual({ have: 1, need: 1, earned: true });
  });
  it('counts the best stars of every activity, so replaying never costs any', () => {
    const attempts = [play(numbers, { ago: 2 }), play(numbers, { ago: 1, right: 0 }), play(letters, { right: 3 }), play(letters, { completed: false })];
    expect(progress({ kind: 'stars', count: 10 }, { attempts })).toEqual({ have: 5, need: 10, earned: false });
    expect(progress({ kind: 'stars', count: 4 }, { attempts })).toEqual({ have: 4, need: 4, earned: true });
  });
  it('counts different finished activities, of a world or an engine when asked', () => {
    const attempts = [play(numbers), play(numbers), play(letters), play('third', { completed: false })];
    expect(progress({ kind: 'activities', count: 9 }, { attempts }).have).toBe(2);
    expect(progress({ kind: 'activities', count: 9, worldId: 'forest' }, { attempts }).have).toBe(1);
    expect(progress({ kind: 'activities', count: 9, engineId: 'counting' }, { attempts }).have).toBe(1);
    expect(progress({ kind: 'activities', count: 9, worldId: 'forest', engineId: 'counting' }, { attempts }).have).toBe(0);
    expect(progress({ kind: 'activities', count: 9, worldId: 'nowhere' }, { attempts }).have).toBe(0);
  });
  it('counts visited worlds. Activities outside the worlds do not count as one', () => {
    expect(progress({ kind: 'worlds', count: 3 }, { attempts: [play(numbers), play(letters), play('teacher')] }).have).toBe(2);
  });
  it('counts doing better than the time before, at the same level or a harder one', () => {
    const improvements = (...plays: Parameters<typeof play>[1][]) =>
      progress({ kind: 'improvement', count: 9 }, { attempts: plays.map((told, index) => play(numbers, { ago: 9 - index, ...told })) }).have;
    expect(improvements({ right: 2 })).toBe(0);
    expect(improvements({ right: 2 }, { right: 4 }, { right: 4 }, { right: 5 })).toBe(2);
    expect(improvements({ right: 5 }, { right: 2 })).toBe(0);
    expect(improvements({ right: 3, level: 2 }, { right: 5, level: 1 })).toBe(0);
    expect(improvements({ right: 5, level: 1 }, { right: 5, level: 2 })).toBe(1);
    expect(improvements({ right: 1 }, { right: 5, completed: false })).toBe(0);
    expect(progress({ kind: 'improvement', count: 9 }, { attempts: [play(numbers, { ago: 1, right: 1 }), play(letters)] }).have).toBe(0);
  });
  it('honours finishing something that was hard', () => {
    const attempts = [play(numbers, { right: 3 }), play(numbers, { right: 4 }), play(numbers, { right: 0, completed: false }), play(letters, { right: 8, of: 10 })];
    expect(progress({ kind: 'perseverance', count: 5 }, { attempts }).have).toBe(1);
  });
  it('counts surprises and missions', () => {
    expect(progress({ kind: 'surprises', count: 3 }, { profile: profile({ surprises: ['a', 'b', 'a'] }) }).have).toBe(2);
    expect(progress({ kind: 'mission', missionId: 'moon' }, { missionsDone: ['moon'] })).toEqual({ have: 1, need: 1, earned: true });
    expect(progress({ kind: 'mission', missionId: 'moon' }, { missionsDone: ['sun'] }).earned).toBe(false);
  });

  describe('mastery', () => {
    const final = activity('final', { worldId: 'kingdom', mastery: true });
    const rule = { kind: 'mastery', worldId: 'kingdom', count: 1 } as const;
    it('means passing the final activity of the world with two stars', () => {
      const earned = (right: number) => progress(rule, { activities: [numbers, final], attempts: [play(final, { right })] }).earned;
      expect(earned(2)).toBe(false);
      expect(earned(3)).toBe(true);
      expect(progress({ ...rule, worldId: 'forest' }, { activities: [final], attempts: [play(final)] }).earned).toBe(false);
      expect(progress({ kind: 'mastery', count: 1 }, { activities: [final], attempts: [play(final)] }).earned).toBe(true);
    });
    it('means mastered skills where there is no final activity, or when activities are not handed over', () => {
      const skills = [{ id: 'count', name: {}, worldId: 'kingdom' }, { id: 'read', name: {}, worldId: 'forest' }];
      const attempts = [5, 4, 3, 2].map((ago) => play(numbers, { ago }));
      expect(progress(rule, { catalog: catalog({ skills }), attempts }).earned).toBe(true);
      expect(progress(rule, { catalog: catalog({ skills }), attempts, activities: [numbers] }).earned).toBe(true);
      expect(progress({ ...rule, worldId: 'forest' }, { catalog: catalog({ skills }), attempts }).earned).toBe(false);
    });
  });

  it('does not count what other children did', () => {
    expect(progress({ kind: 'activities', count: 1 }, { attempts: [play(numbers, { profileId: 'sam' })] }).have).toBe(0);
  });
  it('never takes a reward away', () => {
    const owner = profile({ rewards: [{ id: 'r', earnedAt: daysAgo(9), seen: true }] });
    expect(progress({ kind: 'stars', count: 50 }, { profile: owner })).toEqual({ have: 50, need: 50, earned: true });
  });
});

describe('newRewards', () => {
  const rewards = [
    reward('second', { kind: 'activities', count: 1 }, { order: 2 }),
    reward('far', { kind: 'activities', count: 50 }, { order: 3 }),
    reward('first', { kind: 'welcome' }, { order: 1 }),
    reward('off', { kind: 'welcome' }, { enabled: false }),
  ];
  const attempts = [play(numbers)];
  it('returns what was just earned, in the order of the catalogue', () => {
    expect(newRewards({ ...facts({ catalog: catalog({ rewards }), attempts }), now: NOW }).map((one) => one.id)).toEqual(['first', 'second']);
  });
  it('gives every reward once', () => {
    const owner = profile({ rewards: [{ id: 'first', earnedAt: NOW, seen: false }] });
    expect(newRewards(facts({ catalog: catalog({ rewards }), attempts, profile: owner })).map((one) => one.id)).toEqual(['second']);
  });
  it('copes with an empty catalogue', () => {
    expect(newRewards(facts({ attempts }))).toEqual([]);
  });
});
