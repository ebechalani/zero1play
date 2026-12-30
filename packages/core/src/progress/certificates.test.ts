import { expect, it } from 'vitest';
import { certificateWay, earnsCertificate } from './certificates.ts';
import { activity, daysAgo, play, profile } from './fixtures.ts';

const [count, add, final] = [activity('count', { worldId: 'kingdom' }), activity('add', { worldId: 'kingdom' }), activity('final', { worldId: 'kingdom', mastery: true })];
const earns = (games: Parameters<typeof certificateWay>[0], attempts: Parameters<typeof earnsCertificate>[2], who = profile()) => earnsCertificate('kingdom', games, attempts, who);

it('is won in the final, with two stars', () => {
  const world = [count, add, final];
  expect(certificateWay(world)).toBe('challenge');
  expect(earns(world, [play(count), play(add)])).toBe(false);
  const weak = play(final, { right: 1 });
  expect(weak.stars).toBe(1);
  expect(earns(world, [weak])).toBe(false);
  expect(earns(world, [play(final, { completed: false })])).toBe(false);
  // The other games may still wait: whoever wins the final has understood the world.
  expect(earns(world, [weak, play(final, { stars: 2 })])).toBe(true);
});

it('is won with all games in a world without a final, however many stars there were', () => {
  const world = [count, add];
  expect(certificateWay(world)).toBe('games');
  expect(earns(world, [play(count), play(count)])).toBe(false);
  expect(earns(world, [play(count, { right: 0 }), play(add, { right: 0 })])).toBe(true);
});

it('is won once, and nothing is won where nobody can play', () => {
  const won = profile({ certificates: [{ worldId: 'kingdom', earnedAt: daysAgo(3) }] });
  expect(earns([final], [play(final)], won)).toBe(false);
  expect(earns([final], [play(final)], profile({ certificates: [{ worldId: 'forest', earnedAt: daysAgo(3) }] }))).toBe(true);
  expect(certificateWay([])).toBeNull();
  expect(earns([], [play(final)])).toBe(false);
});
