import { describe, expect, it } from 'vitest';
import phrases from './app-phrases.ts';
import { createLocator } from './places.ts';

const locate = createLocator(['memory', 'counting']);
const placeOf = (id: string) => locate(id).place.id;

describe('where a text stands', () => {
  it('takes the longest beginning that fits', () => {
    expect(['app.home.play', 'app.earn.stars', 'ui.close', 'ui.kids.stars', 'import.added', 'import.drop.letGo'].map(placeOf)).toEqual(['home', 'earning', 'fields', 'playing', 'activities', 'messages']);
  });

  it('puts everything about a game together, its name first', () => {
    expect(['memory.turn', 'memory.paper.help', 'memory-sums.plus', 'engine.memory'].map(placeOf)).toEqual(['memory', 'memory', 'memory', 'memory']);
    expect(locate('engine.memory').rank).toBeLessThan(locate('memory.turn').rank);
  });

  // When this fails, the app has texts in a new place: name their beginning in places.ts.
  it('knows a place for every text of the app', () => {
    const games = phrases.flatMap(({ id }) => (id.startsWith('engine.') ? [id.slice('engine.'.length)] : []));
    const locateAll = createLocator(games);
    const homeless = phrases.filter(({ id }) => locateAll(id).start === 'app' && id.split('.').length > 2);
    const strange = phrases.filter(({ id }) => locateAll(id).start === 'app' && !id.startsWith('app.'));
    expect([...homeless, ...strange].map(({ id }) => id)).toEqual([]);
  });
});
