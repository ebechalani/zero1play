import { NO_FILTER, type Filter } from '@zero1/studio/activity-filter.ts';
import { expect, it } from 'vitest';
import { filterOf, placeAfter, placeOf } from './place.ts';

const read = (address: string) => filterOf(new URLSearchParams(address.split('?')[1]));

it('keeps in the address what the list shows', () => {
  expect(placeOf(NO_FILTER)).toBe('/browse');
  expect(read('/browse')).toEqual(NO_FILTER);
  const filter: Filter = { words: 'قطة & co', worldId: 'letter-forest', engineId: 'memory', age: 5 };
  expect(read(placeOf(filter, 'word-memory'))).toEqual(filter);
  expect(read('/browse?age=old')).toEqual(NO_FILTER);
});

it('comes back to the game that was played last', () => {
  const place = placeOf({ ...NO_FILTER, worldId: 'letter-forest' }, 'word-memory');
  expect(placeAfter(place, 'first letters')).toBe('/browse?world=letter-forest&at=first%20letters');
  expect(placeAfter('/worlds/letter-forest', 'first-letters')).toBe('/worlds/letter-forest');
});
