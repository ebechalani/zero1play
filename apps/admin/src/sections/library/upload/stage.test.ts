import { expect, it } from 'vitest';
import { stagesOf } from './stage.ts';

const thing = (status: 'draft' | 'published' | 'hidden', updatedAt: string) => ({ status, updatedAt });

it('tells drafts from what waits for the next release, and from what children have already', () => {
  const things = [
    thing('draft', '2026-05-01T08:00:00.000Z'),
    thing('draft', '2026-05-03T08:00:00.000Z'),
    thing('published', '2026-05-01T08:00:00.000Z'),
    thing('published', '2026-05-03T08:00:00.000Z'),
    thing('hidden', '2026-05-03T08:00:00.000Z'),
  ];
  expect(stagesOf(things, '2026-05-02T08:00:00.000Z')).toEqual({ drafts: 2, ready: 1, out: 1 });
  // Nothing was ever published.
  expect(stagesOf(things)).toEqual({ drafts: 2, ready: 2, out: 0 });
});
