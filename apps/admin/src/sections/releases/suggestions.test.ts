import { describe, expect, it } from 'vitest';
import type { ItemKind, PackChange, ReleasePreview } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n';
import { words } from '../../test-kit.tsx';
import type { ChangeGroup, ChangeType } from './changes.ts';
import { suggestWords } from './suggestions.ts';

const group = (kind: ItemKind, type: ChangeType, ...names: string[]): ChangeGroup => ({
  kind,
  changes: names.map((name) => ({ kind, id: name, type, name: words(name) })),
  counts: { added: 0, changed: 0, removed: 0, [type]: names.length },
});
const many = (count: number) => Array.from({ length: count }, (_, i) => `n${i}`);
const preview = (nextRelease: number, ...newPacks: string[]): ReleasePreview => ({
  nextRelease,
  changes: [],
  packs: newPacks.map((id): PackChange => ({ id, name: { en: id, fr: id, ar: 'الْمَزْرَعَةُ' }, change: 'new', fromVersion: null, toVersion: 1, downloadBytes: 1 })),
  problems: [],
});

describe('the words for a release', () => {
  it('greet children with what is new for them', () => {
    expect(suggestWords(preview(1), []).title.en).toBe('A whole world to discover');
    expect(suggestWords(preview(2, 'Farm', 'Sea'), [group('activity', 'added', 'x')]).title).toMatchObject({ en: 'New: Farm and Sea' });
    expect(suggestWords(preview(2), [group('resource', 'added', 'a', 'b'), group('activity', 'added', 'c'), group('tag', 'added', 'd')]).title).toMatchObject({
      en: 'A new game and 2 new pictures',
      fr: 'Un nouveau jeu et 2 nouvelles images',
    });
    expect(suggestWords(preview(2), [group('tag', 'changed', 'a')]).title.en).toBe('Everything is even better');
  });

  it('are fully vowelled in Arabic, for every number', () => {
    for (const count of [1, 2, 3, 10, 11, 26, 100]) {
      for (const kind of ['activity', 'mission', 'resource', 'reward'] as const) {
        expect(unvowelledWords(suggestWords(preview(2), [group(kind, 'added', ...many(count))]).title.ar!), `${count} ${kind}`).toEqual([]);
      }
    }
    for (const next of [preview(1), preview(2, 'Farm', 'Sea'), preview(2)]) expect(unvowelledWords(suggestWords(next, []).title.ar!)).toEqual([]);
  });

  it('tell grown-ups the names, and count the rest', () => {
    const { notes } = suggestWords(preview(2), [group('resource', 'added', 'sun', 'moon', 'star', 'cloud', 'rain', 'snow'), group('activity', 'changed', 'pairs')]);
    expect(notes).toMatchObject({ en: 'New pictures: sun, moon, star, cloud and 2 more. Small improvements.' });
    expect(suggestWords(preview(2), []).notes).toEqual({ en: '', fr: '', ar: '' });
  });
});
