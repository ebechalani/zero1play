import { afterEach, expect, it } from 'vitest';
import { EVERYTHING } from './find.ts';
import { lookForMissing, shelf } from './shelf.ts';

const before = { ...shelf };
afterEach(() => void Object.assign(shelf, before));

it('opens the table of names for whatever has no name in a language', () => {
  Object.assign(shelf, { search: { ...EVERYTHING, words: 'cow' }, list: { count: 300, scroll: 2000 } });
  lookForMissing('name-fr');
  expect(shelf).toMatchObject({ search: { ...EVERYTHING, gap: 'name-fr' }, view: 'table', list: { scroll: 0 } });
});

it('leaves the library as it was when nobody asks for anything', () => {
  const search = { ...EVERYTHING, words: 'cow' };
  shelf.search = search;
  for (const asked of [null, '', 'nonsense']) lookForMissing(asked);
  expect(shelf.search).toBe(search);
});
