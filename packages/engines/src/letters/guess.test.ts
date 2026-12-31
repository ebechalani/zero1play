import { describe, expect, it } from 'vitest';
import { CLOUDS, guess, isFound, isRaining, NOTHING } from './guess.ts';
import { lettersOf } from './words.ts';

const play = (word: string, keys: string) => {
  const letters = lettersOf(word);
  const after = [...keys].reduce((now, key) => guess(letters, now, key), NOTHING);
  return { after, isFound: isFound(letters, after), isRaining: isRaining(after) };
};

describe('letters: the hidden word', () => {
  it('finds all places of a letter with one key', () => {
    expect([...play('banana', 'a').after.found]).toEqual([1, 3, 5]);
    expect(play('banana', 'ban')).toMatchObject({ isFound: true, isRaining: false });
  });
  it('does not count the same key twice', () => {
    expect(play('cat', 'zzzzzzzzz').after.misses).toBe(1);
  });
  it('rains at the seventh cloud and not before', () => {
    expect(play('cat', 'zxqjkv').isRaining).toBe(false);
    expect(play('cat', 'zxqjkvw')).toMatchObject({ isRaining: true, isFound: false, after: { misses: CLOUDS } });
  });
  it('finds letters with accents and hamza by their simple form', () => {
    expect(play('éléphant', 'elphant').isFound).toBe(true);
    expect(play('أَسَدٌ', 'اسد').isFound).toBe(true);
  });
});
