import { describe, expect, it } from 'vitest';
import { composePacks, CORE_PACK_ID, zPackItem, type AdminItem, type FileRef, type ItemKind, type SaveInput } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { filesOf } from '../../../starter/collection.ts';
import { game as memory, openWorkspace, picture, words } from '../../../test-kit.tsx';
import { createInspector, isFine } from './inspect.ts';

const TIME = '2026-01-01T00:00:00.000Z';
let files = 0;
/** Every picture is a file of its own with a size of its own, so that no mix-up can hide in a sum. */
const file = (): FileRef => ({ hash: (++files).toString(16).padStart(64, '0'), mime: 'image/svg+xml', bytes: 2 ** files, name: 'drawing.svg' });
const drawn = (id: string, more: object = {}) => picture(id, { image: file(), ...more });
/** Two pairs are enough on every level. */
const game = (id: string, items: string[]) => memory(id, items, { config: { items, levels: { 1: { pairs: 2 }, 2: { pairs: 2 }, 3: { pairs: 2 } } } });
const ready = (input: SaveInput, inCore = true): SaveInput => ({ ...input, status: 'published', inCore });
const other = (kind: ItemKind, id: string, data: object, inCore = true) => ({ kind, id, data: { id, ...data }, status: 'published', inCore, baseVersion: null }) as unknown as SaveInput;
const lesson = (id: string, games: string[], more: object = {}) => other('sequence', id, { schema: 1, version: 1, title: words(id), steps: games.map((activityId) => ({ activityId })), createdAt: TIME, updatedAt: TIME, ...more }, false);
const box = (id: string, more: object) => zPackItem.parse({ id, name: words(id), description: {}, ...more });

/** A small library: some of it for everybody, some of it only in packs, one draft. */
const workspace = await openWorkspace([
  ...['sun', 'moon'].map((id) => ready(drawn(id))),
  ...['star', 'comet', 'poster'].map((id) => ready(drawn(id), false)),
  drawn('sketch'),
  ready(game('sky', ['sun', 'moon'])),
  ready(game('night', ['moon', 'star']), false),
  ready(game('space', ['star', 'comet']), false),
  ready(game('rough', ['sun', 'sketch'])),
  lesson('evening', ['night', 'sky'], { cover: file() }),
]);
const items = [...workspace.getState().items.values()].flatMap((ofKind) => [...ofKind.values()]);
const inspector = createInspector(ENGINES);
inspector.update(items, []);

/** The same pack as a real release makes it. */
function released(pack: ReturnType<typeof box>) {
  const item = { kind: 'pack', id: pack.id, data: pack, status: 'published', inCore: true, version: 1, updatedAt: TIME, updatedBy: 'One' } as AdminItem;
  const { packs } = composePacks({ items: [...items, item], engines: ENGINES });
  const sizes = (id: string) => {
    const { cover, resources, activities, sequences, missions } = packs.find((one) => one.id === id)!;
    return new Map(filesOf([cover, resources, activities, sequences, missions]).map(({ hash, bytes }) => [hash, bytes]));
  };
  const made = packs.find(({ id }) => id === pack.id)!;
  const everybody = sizes(CORE_PACK_ID);
  const sum = (all: Iterable<number>) => [...all].reduce((total, bytes) => total + bytes, 0);
  const own = sizes(pack.id);
  return { made, bytes: sum(own.values()), newBytes: sum([...own].filter(([hash]) => !everybody.has(hash)).map(([, bytes]) => bytes)) };
}
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id).toSorted();

describe('what a pack brings', () => {
  const packs = {
    'a game and an extra picture': box('one', { activityIds: ['space'], resourceIds: ['poster'] }),
    'a lesson with a cover of its own': box('two', { sequenceIds: ['evening'] }),
    'things that everybody has already': box('three', { activityIds: ['sky'], coverId: 'sun' }),
  };
  for (const [name, pack] of Object.entries(packs)) {
    it(`is exactly what a release puts into the box: ${name}`, () => {
      const content = inspector.packContent(pack);
      const { made, bytes, newBytes } = released(pack);
      expect(content.activityIds.toSorted()).toEqual(ids(made.activities));
      expect(content.resourceIds.toSorted()).toEqual(ids(made.resources));
      expect(content.sequenceIds.toSorted()).toEqual(ids(made.sequences));
      expect({ bytes: content.bytes, newBytes: content.newBytes }).toEqual({ bytes, newBytes });
    });
  }

  it('comes with the games of its lessons, and nothing has to be downloaded twice', () => {
    const content = inspector.packContent(packs['a lesson with a cover of its own']);
    expect(content.activityIds.toSorted()).toEqual(['night', 'sky']);
    expect(content.newBytes).toBeLessThan(content.bytes);
    expect(inspector.packContent(packs['things that everybody has already']).newBytes).toBe(0);
  });

  it('is told together with the troubles of this pack only', () => {
    const troubles = (pack: ReturnType<typeof box>) => inspector.packContent(pack).problems.map(({ level, id }) => `${level} ${id}`);
    expect(troubles(packs['a game and an extra picture'])).toEqual([]);
    expect(troubles(box('four', { activityIds: ['rough', 'space'] }))).toEqual(['error rough', 'warning four']);
    expect(troubles(box('five', {}))).toEqual(['error five']);
  });
});

describe('what everybody has', () => {
  it('is what a release puts into the starter collection', () => {
    const core = inspector.coreContent();
    const { packs } = composePacks({ items: items.filter(({ id }) => id !== 'rough'), engines: ENGINES });
    const made = packs.find(({ id }) => id === CORE_PACK_ID)!;
    expect(core.resourceIds.toSorted()).toEqual(ids(made.resources));
    expect(core.activityIds.filter((id) => id !== 'rough').toSorted()).toEqual(ids(made.activities));
  });
});

describe('looking at every game', () => {
  it('finds pictures that are not ready, and only where it matters', () => {
    expect(inspector.activityIds().toSorted()).toEqual(['night', 'rough', 'sky', 'space']);
    expect(isFine(inspector.check('sky'))).toBe(true);
    expect(inspector.check('rough').drafts).toEqual(['sketch']);
  });

  it('does the work again only after something that matters has changed', async () => {
    const own = createInspector(ENGINES);
    own.update(items, []);
    const before = own.check('sky');
    const [sketch] = await workspace.saveMany([{ kind: 'resource', id: 'sketch', data: workspace.item('resource', 'sketch')!.data, status: 'published', inCore: true, baseVersion: 1 }]);
    own.update([sketch], []);
    expect(own.check('sky')).toBe(before);
    expect(own.check('rough').drafts).toEqual([]);
    own.update([], [{ kind: 'resource', id: 'sketch' }]);
    expect(own.check('rough').issues.length).toBeGreaterThan(0);
    own.update([], [{ kind: 'activity', id: 'rough' }]);
    expect(own.activityIds()).not.toContain('rough');
  });
});
