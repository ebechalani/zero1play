import { createMemoryStorage, CORE_PACK_ID, zCatalog, zInstalledPack, type Catalog, type InstalledPack, type PackDraft, type ResourceNote } from '@zero1/core';
import { activity, bytesOf, lesson, NOW, pack, picture, resource } from '@zero1/core/content/test-kit.ts';
import { describe, expect, it, vi } from 'vitest';
import { createAppLibrary } from './library.ts';
import type { StarterFiles } from './starter.ts';

/** A pack as it is after it was installed. */
async function installed(id: string, changes: Partial<PackDraft> = {}): Promise<InstalledPack> {
  const file = await picture('manifest');
  const { requires: _, ...draft } = await pack(id, [], changes);
  const manifest = { ...draft, version: 1, files: [], requires: { app: '0.1.0', engines: {} } };
  const { name, type, color, ageRange, languages, description, cover } = manifest;
  const signature = { keyId: 'test', value: 'test' };
  const summary = { id, version: 1, name, type, color, ageRange, languages, description, cover, manifest: { ...file, mime: 'application/json' }, bytes: 0, requires: manifest.requires, signature, counts: { activities: 0, resources: 0, sequences: 0, missions: 0, printables: 0 } };
  return zInstalledPack.parse({ id, release: 1, summary, manifest, source: 'online', installedAt: NOW });
}
const createLibrary = (starter: StarterFiles | null = null) => {
  const storage = createMemoryStorage();
  return { storage, library: createAppLibrary(storage, starter) };
};

describe('the library', () => {
  it('shows the newest of everything, and the core collection where packs agree', async () => {
    const { library } = createLibrary();
    const cow = (version: number, name: string) => resource('cow', { version, name: { en: name } });
    const [sea, core, zoo] = await Promise.all([
      installed('sea', { resources: [cow(2, 'Sea cow'), resource('fish', { name: { en: 'Fish of the sea' } })], activities: [activity('shared', [], { version: 3 }), activity('dive')], sequences: [lesson('week', ['dive'])] }),
      installed(CORE_PACK_ID, { resources: [cow(1, 'Cow'), resource('fish')], activities: [activity('shared', [], { version: 2 })] }),
      installed('zoo', { resources: [cow(2, 'Zoo cow')], activities: [] }),
    ]);
    library.setContent([zoo, sea, core], new Map());
    expect(library.resource('cow')!.name.en).toBe('Sea cow');
    expect(library.resource('fish')!.name.en).toBe('fish');
    expect(library.activity('shared')!.version).toBe(3);
    expect(library.resources().map(({ id }) => id).sort()).toEqual(['cow', 'fish']);
    expect(library.packsOf('shared').sort()).toEqual(['sea', CORE_PACK_ID].sort());
    expect(library.packsOf('nothing')).toEqual([]);
    expect(library.sequences().map(({ id }) => id)).toEqual(['week']);
  });

  it('joins the catalogues of all packs, and the core collection has the last word', async () => {
    const { library } = createLibrary();
    const catalog = (words: Record<string, string>, pairs: number): Catalog =>
      zCatalog.parse({ translations: Object.entries(words).map(([id, en]) => ({ id, text: { en } })), difficulty: { memory: { 1: { pairs } } } });
    library.setContent([await installed('sea', { catalog: catalog({ hello: 'Ahoy', bye: 'Farewell' }, 9) }), await installed(CORE_PACK_ID, { catalog: catalog({ hello: 'Hello' }, 3) })], new Map());
    expect(library.catalog.translations).toEqual([{ id: 'hello', text: { en: 'Hello' } }, { id: 'bye', text: { en: 'Farewell' } }]);
    expect(library.catalog.difficulty).toEqual({ memory: { 1: { pairs: 3 } } });
  });

  it('keeps its lists until something changes, and tells everybody then', async () => {
    const { library } = createLibrary();
    const packs = [await installed(CORE_PACK_ID, { resources: [resource('cow')] })];
    library.setContent(packs, new Map());
    const lists = [library.resources(), library.activities(), library.sequences(), library.missions(), library.catalog];
    expect([library.resources(), library.activities(), library.sequences(), library.missions(), library.catalog].every((list, i) => list === lists[i])).toBe(true);

    const listener = vi.fn();
    const stop = library.subscribe(listener);
    const { revision } = library;
    const notes: ResourceNote[] = [
      { id: 'cow', name: { en: 'Bella' }, attributes: { color: 'brown' }, favorite: false, usedAt: null },
      { id: 'ghost', attributes: {}, favorite: true, usedAt: null },
    ];
    library.setContent(packs, new Map(notes.map((note) => [note.id, note])));
    expect(library.revision).toBe(revision + 1);
    expect(library.resource('cow')).toMatchObject({ name: { en: 'Bella' }, attributes: { color: 'brown' } });
    expect(library.resource('ghost')).toBeUndefined();
    // The published content itself is never changed.
    expect(packs[0].manifest.resources[0].name.en).toBe('cow');
    stop();
    library.setContent([], new Map());
    expect(listener).toHaveBeenCalledOnce();
    expect(library.resources()).toEqual([]);
  });
});

describe('files', () => {
  it('get one address, however many ask for it at once', async () => {
    const { storage, library } = createLibrary();
    const cow = await picture('cow');
    expect(library.fileUrlNow(cow)).toBeUndefined();
    await expect(library.fileUrl(cow)).rejects.toThrow('not on this device');
    // It was not there a moment ago. Now it is, and an earlier failure is forgotten.
    await storage.blobs.put(cow.hash, { bytes: bytesOf(cow), mime: cow.mime });
    const reading = vi.spyOn(storage.blobs, 'get');
    const urls = await Promise.all([library.fileUrl(cow), library.fileUrl(cow), library.fileUrl(cow)]);
    expect(new Set(urls).size).toBe(1);
    expect(library.fileUrlNow(cow)).toBe(urls[0]);
    expect(await library.fileUrl(cow)).toBe(urls[0]);
    expect(reading).toHaveBeenCalledOnce();
    const blob = await (await fetch(urls[0])).blob();
    expect([blob.type, new Uint8Array(await blob.arrayBuffer())]).toEqual(['image/webp', bytesOf(cow)]);
  });

  it('that ship with the app are used from there', async () => {
    const [cow, pig] = await Promise.all([picture('cow'), picture('pig')]);
    const starter: StarterFiles = { has: (hash) => hash === cow.hash, url: (hash) => `./starter/${hash}`, read: async (hash) => (hash === cow.hash ? { bytes: bytesOf(cow), mime: cow.mime } : undefined) };
    const { storage, library } = createLibrary(starter);
    expect(library.fileUrlNow(cow)).toBe(`./starter/${cow.hash}`);
    expect(await library.fileUrl(cow)).toBe(`./starter/${cow.hash}`);
    expect((await library.fileBytes(cow))!.bytes).toEqual(bytesOf(cow));
    expect(await library.fileBytes(pig)).toBeUndefined();
    expect(await library.missingFiles([cow, pig, pig])).toEqual(new Set([pig.hash]));
    await storage.blobs.put(pig.hash, { bytes: bytesOf(pig), mime: pig.mime });
    expect(await library.missingFiles([cow, pig])).toEqual(new Set());
  });
});
