// The ready-made sorting games, as children meet them.
import { planActivity, type Activity, type Difficulty, type FileRef, type Resource } from '@zero1/core';
import { CATALOG, starterItems } from '@zero1/content';
import { describe, expect, it } from 'vitest';
import { ENGINES } from '../logic.ts';
import type { SortingConfig, SortingRound } from './logic.ts';

/** Every picture has a file of its own. What is in it does not matter here. */
const fileOf = (name: string): FileRef => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime: 'image/svg+xml', bytes: 1000 });
const files = Object.assign(new Map<string, FileRef>(), { get: fileOf });
const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
const resources = new Map(items.flatMap(({ kind, data }) => (kind === 'resource' ? [[data.id, data as Resource] as const] : [])));
const games = items.flatMap(({ kind, data }) => (kind === 'activity' && (data as Activity).engine.id === 'sorting' ? (data as Activity) : []));
const library = { resource: (id: string) => resources.get(id), catalog: CATALOG };

describe('every ready-made sorting game', () => {
  it.each(games.map((game) => [game.id, game] as const))('%s brings something new in every round, at every level', (_, game) => {
    for (const difficulty of [1, 2, 3] as Difficulty[]) {
      const rounds = planActivity(game, ENGINES, library, { lang: 'en', difficulty, numerals: 'western', seed: 1 }).rounds as SortingRound[];
      expect(rounds.length, `rounds at level ${difficulty}`).toBeGreaterThan(1);
      const things = rounds.map(({ pieces }) => pieces.map(({ resourceId }) => resourceId).sort().join());
      expect(new Set(things).size, `different rounds at level ${difficulty}: ${things.join(' | ')}`).toBe(rounds.length);
    }
  });

  it.each(games.map((game) => [game.id, game.config as SortingConfig] as const))('%s shows on its baskets nothing that has to be sorted', (_, { baskets, items }) => {
    const icons = baskets.map(({ iconId }) => iconId);
    expect(items.filter(({ resourceId }) => icons.includes(resourceId))).toEqual([]);
  });
});
