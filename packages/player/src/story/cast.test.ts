import { describe, expect, it } from 'vitest';
import { castAt, castOfAll, musicOf } from './cast.ts';

const said = (...speakers: string[]) => speakers.map((speaker) => ({ speaker }));

describe('the stage of a story', () => {
  it('gives Zero and One their usual sides, whoever begins', () => {
    expect(castAt(said('zero', 'one', 'zero'), 0)).toEqual({ start: 'zero', end: 'one' });
    expect(castAt(said('one', 'zero'), 0)).toEqual({ start: 'zero', end: 'one' });
    expect(castAt(said('one', 'grandma'), 1)).toEqual({ start: 'grandma', end: 'one' });
    expect(castAt(said('grandma', 'zero'), 0)).toEqual({ start: 'zero', end: 'grandma' });
    expect(castAt(said('grandma', 'grandpa'), 0)).toEqual({ start: 'grandma', end: 'grandpa' });
  });

  it('leaves somebody who speaks alone on one side', () => {
    expect(castAt(said('zero', 'zero'), 1)).toEqual({ start: null, end: 'zero' });
    expect(castAt([], 0)).toEqual({ start: null, end: null });
  });

  it('lets a third one take the place of whoever was silent for longer', () => {
    const lines = said('zero', 'one', 'grandma', 'one', 'zero');
    expect([0, 1, 2, 3, 4].map((index) => castAt(lines, index))).toEqual([
      { start: 'zero', end: 'one' },
      { start: 'zero', end: 'one' },
      { start: 'grandma', end: 'one' },
      { start: 'grandma', end: 'one' },
      { start: 'zero', end: 'one' },
    ]);
  });

  it('lets two say goodbye, even when only one has spoken', () => {
    expect(castOfAll(said('zero', 'one'))).toEqual({ start: 'zero', end: 'one' });
    expect(castOfAll(said('zero'))).toEqual({ start: 'zero', end: 'one' });
    expect(castOfAll(said('one'))).toEqual({ start: 'zero', end: 'one' });
    expect(castOfAll(said('grandma'))).toEqual({ start: 'zero', end: 'grandma' });
    expect(castOfAll([])).toEqual({ start: 'zero', end: 'one' });
  });

  it('sounds like its world, otherwise like its scenery', () => {
    const catalog = {
      worlds: [{ id: 'space', backgroundId: 'bg-space', music: 'stars' }, { id: 'quiet', backgroundId: 'bg-desk', music: null }],
      themes: [{ id: 'farm', backgroundId: 'bg-farm', music: 'cows' }],
    } as unknown as Parameters<typeof musicOf>[0];
    expect(musicOf(catalog, 'space', 'bg-farm')).toBe('stars');
    expect(musicOf(catalog, null, 'bg-farm')).toBe('cows');
    expect(musicOf(catalog, 'quiet', 'bg-space')).toBe('stars');
    expect(musicOf(catalog, null, 'bg-desk')).toBeNull();
    expect(musicOf(catalog, null, undefined)).toBeNull();
  });
});
