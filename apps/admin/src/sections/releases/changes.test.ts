import { describe, expect, it } from 'vitest';
import type { AdminItem, ItemKind, PackChange, PublishedRelease, ReleasePreview } from '@zero1/core';
import { game, picture, words } from '../../test-kit.tsx';
import { countByPerson, countChanges, describeChanges, findLeftBehind, fingerprint, isEmpty } from './changes.ts';

const at = (minute: number) => `2026-05-01T10:${String(minute).padStart(2, '0')}:00.000Z`;
const saved = (input: { kind: ItemKind; id: string; data: unknown }, minute: number, more: Partial<AdminItem> = {}) =>
  ({ ...input, version: 1, status: 'published', inCore: true, updatedAt: at(minute), updatedBy: 'Eddy', ...more }) as AdminItem;
const pack = (id: string) => ({ kind: 'pack' as const, id, data: { id, name: words(id) } });
const library = (...all: AdminItem[]) => {
  const items = new Map<ItemKind, Map<string, AdminItem>>();
  for (const item of all) items.set(item.kind, new Map(items.get(item.kind)).set(item.id, item));
  return { items, releases: [{ release: 4, current: true, publishedAt: at(30) } as PublishedRelease] };
};
const packChange = (id: string, change: PackChange['change'], more: Partial<PackChange> = {}): PackChange => ({ id, name: words(id), change, fromVersion: 1, toVersion: 2, downloadBytes: 10, ...more });
const preview = (changes: ReleasePreview['changes'], packs: PackChange[] = [], more: Partial<ReleasePreview> = {}): ReleasePreview => ({ nextRelease: 5, changes, packs, problems: [], ...more });
const change = (kind: ItemKind, lists: Partial<Record<'added' | 'changed' | 'removed', string[]>>) => ({ kind, added: [], changed: [], removed: [], ...lists });

describe('the changes of a release', () => {
  it('have a name, a person and an order: pictures first, new things first, the newest first', () => {
    const state = library(saved(picture('sun'), 40), saved(picture('moon'), 45, { updatedBy: 'Wissam' }), saved(picture('cow'), 50), saved(game('pairs', ['sun']), 55));
    const ball = { kind: 'resource' as const, id: 'ball', name: 'red ball', removedAt: at(41), who: 'Wissam' };
    const groups = describeChanges(
      preview([change('activity', { changed: ['pairs'] }), change('resource', { added: ['sun', 'moon'], changed: ['cow'], removed: ['ball'] })]),
      state,
      [ball],
      [],
    );
    expect(groups.map(({ kind }) => kind)).toEqual(['resource', 'activity']);
    expect(groups[0].changes.map(({ id, type }) => `${type} ${id}`)).toEqual(['added moon', 'added sun', 'changed cow', 'removed ball']);
    expect(groups[0].changes.at(-1)).toEqual({ kind: 'resource', id: 'ball', type: 'removed', name: { en: 'red ball' }, was: ball, who: 'Wissam', at: at(41) });
    expect(groups[0].counts).toEqual({ added: 2, changed: 1, removed: 1 });
    expect(countChanges(groups)).toBe(5);
    expect(countByPerson(groups)).toEqual([{ who: 'Eddy', count: 3 }, { who: 'Wissam', count: 2 }]);
  });

  it('count a pack only when somebody worked on the pack itself', () => {
    const state = library(saved(pack('farm'), 40), saved(pack('space'), 10));
    const packs = [packChange('zero1-core', 'updated'), packChange('farm', 'updated'), packChange('space', 'updated'), packChange('sea', 'new')];
    expect(describeChanges(preview([], packs), state, [], [])).toMatchObject([{ kind: 'pack', changes: [{ id: 'sea', type: 'added' }, { id: 'farm', type: 'changed' }] }]);
    expect(describeChanges(preview([], [packChange('space', 'updated')]), state, [], [])).toEqual([]);
    expect(isEmpty(preview([], [packChange('space', 'updated')]))).toBe(false);
    expect(isEmpty(preview([], [packChange('space', 'unchanged')]))).toBe(true);
  });

  it('leave out what only waits for a missing picture', () => {
    const [untouched, edited, hidden] = [saved(game('pairs', ['sun']), 10), saved(game('count', ['sun']), 40), saved(game('old', ['sun']), 41, { status: 'hidden' })];
    const state = library(untouched, edited, hidden);
    const sun = { kind: 'resource' as const, id: 'sun', name: 'sun', removedAt: at(39) };
    const groups = describeChanges(preview([change('activity', { removed: ['pairs', 'count', 'old'] })]), state, [sun], [{ type: 'deleted', level: 'error', was: sun, users: [untouched, edited] }]);
    expect(groups[0].changes.map(({ id, type }) => `${type} ${id}`)).toEqual(['changed count', 'removed old']);
    expect(groups[0].counts).toEqual({ added: 0, changed: 1, removed: 1 });
  });

  it('are the same as long as the same thing would go out', () => {
    const seen = preview([change('resource', { added: ['sun'] })], [packChange('farm', 'updated')]);
    expect(fingerprint(structuredClone(seen))).toBe(fingerprint(seen));
    expect(fingerprint({ ...seen, nextRelease: 6 })).not.toBe(fingerprint(seen));
    expect(fingerprint({ ...seen, packs: [packChange('farm', 'updated', { toVersion: 3 })] })).not.toBe(fingerprint(seen));
  });
});

it('tells what stays behind: drafts, and new things that are in no pack', () => {
  const state = library(
    saved(picture('sketch'), 40, { status: 'draft' }),
    saved(picture('lost'), 41, { inCore: false }),
    saved(picture('packed'), 42, { inCore: false }),
    saved(picture('older'), 5, { inCore: false }),
    saved(picture('sun'), 43),
  );
  const left = findLeftBehind(preview([change('resource', { added: ['packed', 'sun'] })]), state);
  expect(left.drafts.map(({ id }) => id)).toEqual(['sketch']);
  expect(left.homeless.map(({ id }) => id)).toEqual(['lost']);
});
