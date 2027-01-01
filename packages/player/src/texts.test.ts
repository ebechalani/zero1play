import { expect, it } from 'vitest';
import { PRAISE, praiseFor } from './texts.ts';

it('praises what has happened in the round', () => {
  expect(praiseFor(true, 0, 0)).toBe(PRAISE.firstTry);
  expect(praiseFor(true, 0, 2)).toBe(PRAISE.keptTrying);
  expect(praiseFor(true, 1, 2)).toBe(PRAISE.withHelp);
});

it('speaks of no solution and of no victory where a game can also be lost', () => {
  for (const [hints, mistakes] of [[0, 0], [1, 0], [0, 2]]) expect(praiseFor(false, hints, mistakes)).toBe(PRAISE.played);
  for (const { en } of PRAISE.played) expect(en).not.toMatch(/made it|solved|found|right|won\b|win/i);
});
