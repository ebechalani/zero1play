import { describe, expect, it } from 'vitest';
import { scoreSession, type SessionTally } from './score.ts';

const rules = { scoring: 'stars', passAccuracy: 0.6 } as const;
const tally = (changes: Partial<SessionTally>): SessionTally => ({ firstTry: 5, questions: 5, mistakes: 0, hints: 0, completed: true, ...changes });
const stars = (changes: Partial<SessionTally>, other = {}) => scoreSession(tally(changes), { ...rules, ...other }).stars;

describe('scoreSession', () => {
  it('always gives a star for finishing, however hard it was', () => {
    expect(scoreSession(tally({ firstTry: 0, mistakes: 40, hints: 20 }), rules)).toEqual({ accuracy: 0, stars: 1 });
  });
  it('gives more stars for more questions right the first time', () => {
    expect(stars({ firstTry: 2, mistakes: 3 })).toBe(1);
    expect(stars({ firstTry: 3, mistakes: 2 })).toBe(2);
    expect(stars({ firstTry: 4, mistakes: 1 })).toBe(2);
    expect(stars({})).toBe(3);
  });
  it('forgives one slip in a longer activity', () => {
    expect(stars({ firstTry: 9, questions: 10, mistakes: 1 })).toBe(3);
  });
  it('rewards independence: hints and guessing cost the third star, leaning on hints also the second', () => {
    expect(stars({ hints: 1 })).toBe(3);
    expect(stars({ hints: 2 })).toBe(2);
    expect(stars({ hints: 3 })).toBe(1);
    expect(stars({ firstTry: 9, questions: 10, mistakes: 6 })).toBe(2);
  });
  it('follows the pass mark of the activity', () => {
    expect(stars({ firstTry: 4, mistakes: 1 }, { passAccuracy: 0.9 })).toBe(1);
    expect(stars({}, { passAccuracy: 1 })).toBe(3);
    expect(stars({ firstTry: 0, mistakes: 5 }, { passAccuracy: 0 })).toBe(2);
  });
  it('gives no stars before the end, but still measures', () => {
    expect(scoreSession(tally({ firstTry: 1, questions: 2, completed: false }), rules)).toEqual({ accuracy: 0.5, stars: 0 });
    expect(scoreSession(tally({ firstTry: 0, questions: 0, completed: false }), rules)).toEqual({ accuracy: 0, stars: 0 });
  });
  it('only rewards finishing when the activity is not scored', () => {
    expect(scoreSession(tally({}), { ...rules, scoring: 'none' })).toEqual({ accuracy: 1, stars: 1 });
  });
  it('treats free play without questions as well done', () => {
    expect(scoreSession(tally({ firstTry: 0, questions: 0 }), rules)).toEqual({ accuracy: 1, stars: 3 });
  });
  it('never leaves the range of the schema, whatever it is given', () => {
    expect(scoreSession(tally({ firstTry: 9 }), rules).accuracy).toBe(1);
    expect(scoreSession(tally({ firstTry: -3, questions: 5 }), rules).accuracy).toBe(0);
  });
});
