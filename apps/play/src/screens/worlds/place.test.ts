import { expect, it } from 'vitest';
import { EVERYTHING, placeAfter, placeFrom, placeOf, type Place, wayOut } from './place.ts';

const read = (address: string) => placeFrom(new URLSearchParams(address.split('?')[1]));

it('keeps in the address what the list shows', () => {
  expect(placeOf({})).toBe('/browse');
  expect(read('/browse')).toEqual(EVERYTHING);
  for (const place of [
    { words: 'قطة & co', worldId: 'letter-forest', packId: '', isNew: false, group: '', engineId: 'memory', age: 5, tools: true, from: '' },
    { ...EVERYTHING, packId: 'pack-farm' },
    { ...EVERYTHING, isNew: true },
    { ...EVERYTHING, group: 'strategy' },
    // Whoever came from another screen gets back there, also after a game.
    { ...EVERYTHING, tools: true, from: '/create' },
    { ...EVERYTHING, worldId: 'letter-forest', tools: true },
  ] satisfies Place[]) {
    expect(read(placeOf(place, 'word-memory'))).toEqual(place);
  }
  expect(read('/browse?age=old')).toEqual(EVERYTHING);
});

it('takes the tools out as soon as somebody looks for something', () => {
  expect(placeOf({ engineId: 'memory', tools: true })).toBe('/browse?kind=memory');
  expect(read('/browse?kind=memory').tools).toBe(true);
  expect(read('/browse?world=letter-forest').tools).toBe(false);
});

it('comes back to the game that was played last', () => {
  const place = placeOf({ worldId: 'letter-forest' }, 'word-memory');
  expect(placeAfter(place, 'first letters')).toBe('/browse?world=letter-forest&at=first%20letters');
  expect(placeAfter('/worlds/letter-forest', 'first-letters')).toBe('/worlds/letter-forest');
  // Also to the same row, where a game stands in two of them.
  expect(placeAfter(placeOf({}, 'chess-duel', 'strategy'), 'chess-hunt')).toBe('/browse?part=strategy&at=chess-hunt');
});

it('leads out of the list, and not into another part of it', () => {
  expect(wayOut({ ...EVERYTHING, group: 'strategy', from: placeOf({ from: '/worlds/farm' }, '', 'strategy') })).toBe('/worlds/farm');
  expect(wayOut({ ...EVERYTHING, group: 'strategy', from: placeOf({}, '', 'strategy') })).toBe('');
  expect(wayOut({ ...EVERYTHING, from: '/worlds/farm' })).toBe('/worlds/farm');
});
