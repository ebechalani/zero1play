// The groups of the list of all games, with the real games.
import { describe, expect, it } from 'vitest';
import { CATALOG, starterItems } from '@zero1/content';
import { TEMPLATE_GROUPS, type Activity, type FileRef, type Library } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { groupActivities, groupOf, GROUPS, oneOfEach } from './groups.ts';

/** Has every picture that is asked for. */
const files = new (class extends Map<string, FileRef> {
  get = () => ({ hash: 'a'.repeat(64), mime: 'image/png', bytes: 10 }) as FileRef;
})();
const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
const ACTIVITIES = items.flatMap(({ kind, data }) => (kind === 'activity' ? [data as Activity] : []));
const library = { catalog: CATALOG, activities: () => ACTIVITIES } as unknown as Library;

describe('the groups of games', () => {
  it('are those of the studio, and every game has one', () => {
    expect(GROUPS.map(({ id }) => id)).toEqual(TEMPLATE_GROUPS);
    expect(ACTIVITIES.filter((activity) => groupOf(activity, CATALOG) === null)).toEqual([]);
    const counts = GROUPS.map(({ id }) => groupActivities(library, id, 'en').length);
    expect(Math.min(...counts)).toBeGreaterThan(8);
  });

  it('keep every kind of game together', () => {
    for (const { id } of GROUPS) {
      const engines = groupActivities(library, id, 'fr').map(({ engine }) => engine.id);
      const changes = engines.filter((engine, index) => engine !== engines[index - 1]);
      expect(changes, id).toEqual([...new Set(engines)]);
    }
    expect(groupActivities(library, 'strategy', 'ar').map(({ engine }) => engine.id)).toContain('chess');
  });

  it('know the group of an activity that no template has made', () => {
    const [chess] = groupActivities(library, 'strategy', 'en').filter(({ engine }) => engine.id === 'chess');
    expect(groupOf({ ...chess, templateId: null }, CATALOG)).toBe('strategy');
    expect(groupOf({ ...chess, templateId: null, engine: { id: 'from-the-future', version: '1.0.0' } }, CATALOG)).toBeNull();
  });
});

it('shows one of each kind first', () => {
  expect(oneOfEach(['a1', 'a2', 'b1', 'a3', 'c1', 'b2'], ([kind]) => kind)).toEqual(['a1', 'b1', 'c1', 'a2', 'a3', 'b2']);
});
