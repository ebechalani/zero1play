import { describe, expect, it } from 'vitest';
import type { Profile } from '../schema/index.ts';
import { canChangeLevel, chooseLevel } from './adapt.ts';
import { activity, play, profile, type Told } from './fixtures.ts';

const game = activity('game', { skills: ['pairs'], difficulty: 2 });
/** Plays of the same activity, oldest first, one per day. */
const after = (...plays: Told[]) => plays.map((told, index) => play(game, { level: 2, ago: plays.length - index, ...told }));
const choose = (attempts: ReturnType<typeof after>, child = {}, changes = {}) => chooseLevel({ activity: { ...game, ...changes }, attempts, profile: profile(child) });

const great = {};
const okay = { right: 4 };
const poor = { right: 1 };

describe('chooseLevel', () => {
  it('lets the grown-up decide, whatever happened and whatever the activity says', () => {
    expect(choose(after(poor, poor, poor), { level: 3 })).toEqual({ difficulty: 3, reason: 'grown-up' });
    expect(choose([], { level: 1 }, { adaptive: false })).toEqual({ difficulty: 1, reason: 'grown-up' });
  });
  it('keeps the level of an activity that does not adapt', () => {
    expect(choose(after(great, great, great), {}, { adaptive: false })).toEqual({ difficulty: 2, reason: 'fixed' });
  });
  it('starts at the level of the activity', () => {
    expect(choose([])).toEqual({ difficulty: 2, reason: 'start' });
  });

  it('does not move after a single play', () => {
    expect(choose(after(great))).toEqual({ difficulty: 2, reason: 'steady' });
    expect(choose(after(poor))).toEqual({ difficulty: 2, reason: 'steady' });
    expect(choose(after(great, poor))).toEqual({ difficulty: 2, reason: 'steady' });
    expect(choose(after(poor, great))).toEqual({ difficulty: 2, reason: 'steady' });
  });
  it('goes up after two easy plays in a row', () => {
    expect(choose(after(great, great))).toEqual({ difficulty: 3, reason: 'too-easy' });
    expect(choose(after(great, okay))).toEqual({ difficulty: 2, reason: 'steady' });
  });
  it('leaves the level alone where nothing can be right or wrong', () => {
    const free = (...plays: Told[]) => chooseLevel({ activity: game, attempts: after(...plays), profile: profile(), isFree: true });
    expect(free()).toEqual({ difficulty: 2, reason: 'start' });
    expect(free(great, great, great)).toEqual({ difficulty: 2, reason: 'steady' });
    // The child has chosen the large keys again.
    expect(free(great, great, { level: 1 }, { level: 1 }, { level: 1 })).toEqual({ difficulty: 1, reason: 'steady' });
  });
  it('remembers the level chosen in free play, whatever the switch for adapting says', () => {
    const level = (given: Partial<Profile>) => chooseLevel({ activity: { ...game, adaptive: false }, attempts: after(great), profile: { ...profile(), ...given }, isFree: true });
    expect(level({ freeLevels: { [game.id]: 3, other: 1 } })).toEqual({ difficulty: 3, reason: 'steady' });
    expect(level({ freeLevels: { other: 1 } })).toEqual({ difficulty: 2, reason: 'steady' });
    // What a grown-up has chosen for this child counts for every game.
    expect(level({ freeLevels: { [game.id]: 3 }, level: 1 })).toEqual({ difficulty: 1, reason: 'grown-up' });
    expect([canChangeLevel({ adaptive: false }, { level: 'auto' }), canChangeLevel({ adaptive: false }, { level: 'auto' }, true), canChangeLevel({ adaptive: true }, { level: 2 }, true)]).toEqual([false, true, false]);
  });
  it('goes down when the struggle repeats, also with a better play in between', () => {
    expect(choose(after(poor, poor))).toEqual({ difficulty: 1, reason: 'too-hard' });
    expect(choose(after(poor, okay, poor))).toEqual({ difficulty: 1, reason: 'too-hard' });
    expect(choose(after(poor, okay, okay, poor)).reason).toBe('steady');
  });
  it('moves one step at a time and stays between one and three', () => {
    expect(choose(after({ level: 3 }, { level: 3 }))).toEqual({ difficulty: 3, reason: 'steady' });
    expect(choose(after({ level: 1, right: 0 }, { level: 1, right: 0 }))).toEqual({ difficulty: 1, reason: 'steady' });
    expect(choose(after({ level: 3, right: 0 }, { level: 3, right: 0 })).difficulty).toBe(2);
  });
  it('only looks at plays since the level last changed', () => {
    expect(choose(after(great, { level: 3 }))).toEqual({ difficulty: 3, reason: 'steady' });
    expect(choose(after({ level: 3, right: 1 }, poor))).toEqual({ difficulty: 2, reason: 'steady' });
  });
  it('asks for more proof before returning to a level that was too hard', () => {
    const failed = [{ level: 3, right: 1 }, { level: 3, right: 1 }] as const;
    expect(choose(after(...failed, great, great)).reason).toBe('steady');
    expect(choose(after(...failed, great, great, great))).toEqual({ difficulty: 3, reason: 'too-easy' });
  });

  it('does not take help for ease, and much help for a struggle', () => {
    expect(choose(after(great, { hints: 2 })).reason).toBe('steady');
    expect(choose(after({ hints: 4 }, { hints: 3 })).reason).toBe('too-hard');
  });
  it('sees repeated guessing', () => {
    expect(choose(after({ right: 3, mistakes: 9 }, { right: 3, mistakes: 8 })).reason).toBe('too-hard');
  });
  it("compares time with the child's own pace", () => {
    const usual = [okay, okay, okay];
    expect(choose(after(...usual, great, great)).reason).toBe('too-easy');
    expect(choose(after(...usual, great, { durationMs: 200_000 })).reason).toBe('steady');
    // Slow alone is no struggle, slow and shaky is.
    expect(choose(after(...usual, { ...okay, durationMs: 200_000 }, { ...okay, durationMs: 200_000 })).reason).toBe('steady');
    expect(choose(after(...usual, { right: 3, durationMs: 200_000 }, { right: 3, durationMs: 200_000 })).reason).toBe('too-hard');
  });
  it('counts giving up in trouble, but not being called to dinner', () => {
    const gaveUp = { right: 0, of: 2, mistakes: 4, completed: false };
    const calledAway = { right: 1, of: 1, completed: false };
    expect(choose(after(gaveUp, gaveUp)).reason).toBe('too-hard');
    expect(choose(after(great, calledAway, great)).reason).toBe('too-easy');
    expect(choose(after(calledAway)).reason).toBe('start');
  });
  it('ignores other children and other activities', () => {
    const others = [{}, {}].map(() => play(game, { profileId: 'sam', right: 0, level: 2 }));
    expect(choose(others)).toEqual({ difficulty: 2, reason: 'start' });
    expect(choose([play('else', { right: 0 }), play('else', { right: 0 })])).toEqual({ difficulty: 2, reason: 'start' });
  });

  it('starts a new activity where similar ones went well or badly, one step at most', () => {
    const similar = activity('similar', { skills: ['pairs'] });
    const start = (told: Told, difficulty: 1 | 2 | 3) => choose([play(similar, { ago: 2, ...told }), play(similar, { ago: 1, ...told })], {}, { difficulty }).difficulty;
    expect(start({ level: 3 }, 1)).toBe(2);
    expect(start({ level: 1 }, 1)).toBe(1);
    expect(start({ level: 2, right: 0 }, 2)).toBe(1);
    expect(start({ level: 3, right: 0 }, 2)).toBe(2);
    // Another kind of game says nothing about this one.
    expect(choose([1, 2].map(() => play(activity('sort', { engine: 'sorting', skills: ['pairs'] }), { level: 3 }))).difficulty).toBe(2);
  });
  it('is gentle with younger children and braver with older ones', () => {
    const changes = { ageRange: [5, 7] as [number, number] };
    expect(choose([], { age: 4 }, changes).difficulty).toBe(1);
    expect(choose([], { age: 6 }, changes).difficulty).toBe(2);
    expect(choose([], { age: 9 }, changes).difficulty).toBe(3);
    expect(choose([], { age: null }, changes).difficulty).toBe(2);
  });
});
