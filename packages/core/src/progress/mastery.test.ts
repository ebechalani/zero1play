import { describe, expect, it } from 'vitest';
import { activity, play } from './fixtures.ts';
import { skillMastery } from './mastery.ts';

const counting = activity('count', { skills: ['counting'] });
const catalog = { skills: [{ id: 'counting', name: { en: 'Counting' } }] };
const read = (...plays: Parameters<typeof play>[1][]) => skillMastery(plays.map((told) => play(counting, told)), catalog)[0];

describe('skillMastery', () => {
  it('lists every skill of the catalogue, also before the first play', () => {
    expect(skillMastery([], catalog)).toEqual([{ skillId: 'counting', state: 'new', value: 0, lastPlayedAt: null, attempts: 0 }]);
    expect(skillMastery([play(counting)], { skills: [] })).toEqual([]);
  });
  it('does not call one good play mastery', () => {
    expect(read({})).toMatchObject({ state: 'learning', attempts: 1 });
  });
  it('asks for success on more than one occasion', () => {
    expect(read({ ago: 0 }, { ago: 0 }, { ago: 0 }, { ago: 0 }, { ago: 0 }).state).toBe('practising');
    expect(read({ ago: 3 }, { ago: 3 }, { ago: 0 }, { ago: 0 })).toMatchObject({ state: 'mastered', attempts: 4 });
  });
  it('needs fewer plays at harder levels', () => {
    expect(read({ level: 3 }).value).toBeGreaterThan(read({ level: 1 }).value);
    expect(read({ level: 1, ago: 2 }, { level: 1 }).state).toBe('practising');
    expect(read({ level: 3, ago: 2 }, { level: 3 }).state).toBe('mastered');
  });
  it('listens more to what happened lately', () => {
    const better = read({ right: 1, ago: 4 }, { right: 1, ago: 3 }, { ago: 2 }, { ago: 1 });
    const worse = read({ ago: 4 }, { ago: 3 }, { right: 1, ago: 2 }, { right: 1, ago: 1 });
    expect(better.value).toBeGreaterThan(worse.value + 0.1);
  });
  it('returns to practising when a mastered skill gets shaky', () => {
    const good = [9, 8, 7, 6, 5].map((ago) => ({ ago }));
    expect(read(...good).state).toBe('mastered');
    expect(read(...good, { right: 1, ago: 1 }, { right: 1, ago: 0 }).state).not.toBe('mastered');
  });
  it('counts help and unfinished plays as weaker evidence', () => {
    expect(read({ hints: 5 }).value).toBeLessThan(read({}).value);
    expect(read({ completed: false }).value).toBeLessThan(read({}).value);
  });
  it('never masters a skill with mediocre results', () => {
    expect(read(...Array.from({ length: 20 }, (_, index) => ({ right: 3, ago: 20 - index }))).state).toBe('practising');
  });
  it('sorts by date itself, ignores empty visits, and counts a repeated skill id once', () => {
    const twice = { ...play(counting, { ago: 5 }), skills: ['counting', 'counting'] };
    const visit = play(counting, { right: 0, of: 0, completed: false });
    const [skill] = skillMastery([play(counting, { ago: 1 }), visit, twice], catalog);
    expect(skill).toMatchObject({ attempts: 2, lastPlayedAt: play(counting, { ago: 1 }).finishedAt });
  });
});
