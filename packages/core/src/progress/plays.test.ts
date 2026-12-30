import { expect, it } from 'vitest';
import { play } from './fixtures.ts';
import { bestStars, starCount, starsByLevel } from './plays.ts';

it('keeps the best stars of a game, and of each of its levels', () => {
  const plays = [
    play('farm', { level: 1, stars: 2 }),
    play('farm', { level: 1, stars: 3 }),
    play('farm', { level: 1, stars: 1 }),
    play('farm', { level: 3, stars: 0 }),
    // Leaving in the middle brings no stars.
    play('farm', { level: 2, stars: 3, completed: false }),
    play('barn', { level: 2, stars: 2 }),
  ];
  expect(starsByLevel(plays, 'farm')).toEqual({ 1: 3, 3: 0 });
  expect(starsByLevel(plays, 'barn')).toEqual({ 2: 2 });
  expect(starsByLevel(plays, 'pond')).toEqual({});
  expect([...bestStars(plays)]).toEqual([['farm', 3], ['barn', 2]]);
  expect(starCount(plays)).toBe(5);
});
