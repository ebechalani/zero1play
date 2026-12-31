import { describe, expect, it, vi } from 'vitest';
import { AdminError, sha256, type Bytes, type FileRef, type SaveInput } from '@zero1/core';
import { openWorkspace, picture, words } from '../test-kit.tsx';
import { createStarterImport, type StarterSources } from './importer.ts';

const drawing = (id: string) => new TextEncoder().encode(`<svg id="${id}"/>`) as Bytes;

/** A collection of pictures, each with its own drawing, beside a library that already has some things. */
async function portal(count: number, already: SaveInput[] = []) {
  const ids = Array.from({ length: count }, (_, i) => `p${String(i).padStart(3, '0')}`);
  const bytes = new Map<string, Bytes>();
  const collection: SaveInput[] = [];
  for (const id of ids) {
    const hash = await sha256(drawing(id));
    bytes.set(hash, drawing(id));
    collection.push({ ...picture(id, { image: { hash, mime: 'image/svg+xml', bytes: drawing(id).length, name: `${id}.svg` } }), status: 'published' });
  }
  const workspace = await openWorkspace(already);
  const sources = {
    readCollection: vi.fn<StarterSources['readCollection']>(async () => collection),
    readFile: vi.fn(async (file: FileRef) => bytes.get(file.hash)!),
    wait: vi.fn(async (_ms: number) => {}),
  };
  const starter = createStarterImport(workspace, sources);
  // The server itself, and what the import asks of it.
  const { uploadFile: upload, saveMany: save } = workspace.backend;
  const uploads = vi.spyOn(workspace.backend, 'uploadFile');
  const saves = vi.spyOn(workspace.backend, 'saveMany');
  return { workspace, sources, starter, upload, uploads, save, saves, there: () => workspace.all('resource').length };
}
const offline = () => new AdminError('offline', 'gone');

describe('adding the starter collection', () => {
  it('brings every file before the item that shows it, and says how far it is', async () => {
    const { workspace, starter, uploads, save, saves, there } = await portal(60);
    const shares: number[] = [];
    await starter.look();
    expect(starter.getState()).toMatchObject({ phase: 'incomplete', share: 0 });
    starter.subscribe(({ share }) => shares.push(share));
    const files = (workspace.backend as unknown as { files: Map<string, unknown> }).files;
    saves.mockImplementation(async (items) => {
      for (const { data } of items) expect(files.has((data as { image: FileRef }).image.hash)).toBe(true);
      return save(items);
    });
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'complete', share: 1, missing: [], hasAdded: true, error: null });
    expect(shares).toEqual(shares.toSorted((a, b) => a - b));
    expect(new Set(shares).size).toBeGreaterThan(50);
    expect(there()).toBe(60);
    expect(uploads).toHaveBeenCalledTimes(60);
    expect(saves.mock.calls.length).toBeGreaterThan(1);
  });

  it('goes on where it stopped when the connection breaks', async () => {
    const { starter, upload, uploads, sources, there } = await portal(60);
    await starter.look();
    let isOffline = false;
    uploads.mockImplementation(async (...file) => {
      if (uploads.mock.calls.length > 40) isOffline = true;
      if (isOffline) throw offline();
      return upload(...file);
    });
    await starter.start();
    const { phase, error, share, missing } = starter.getState();
    expect({ phase, error }).toMatchObject({ phase: 'incomplete', error: { code: 'offline' } });
    expect(sources.wait).toHaveBeenCalled();
    expect(there()).toBeGreaterThan(0);
    expect(missing).toHaveLength(60 - there());
    expect(share).toBeGreaterThan(there() / 60);

    const arrived = new Set(uploads.mock.calls.slice(0, 40).map(([, , name]) => name));
    uploads.mockClear().mockImplementation(upload);
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'complete', error: null });
    expect(there()).toBe(60);
    expect(uploads.mock.calls.filter(([, , name]) => arrived.has(name))).toEqual([]);
  });

  it('waits out a short interruption without a word', async () => {
    const { workspace, starter, uploads, save, saves, sources, there } = await portal(3);
    await starter.look();
    vi.spyOn(workspace.backend, 'removed').mockRejectedValueOnce(offline());
    uploads.mockRejectedValueOnce(offline());
    // The portion arrives, only the answer does not.
    saves.mockImplementationOnce(async (items) => {
      await save(items);
      throw offline();
    });
    await starter.start();
    expect(sources.wait.mock.calls).toEqual([[1000], [1000], [1000]]);
    expect(starter.getState()).toMatchObject({ phase: 'complete', error: null });
    expect(there()).toBe(3);
  });

  it('finishes the portion at hand when somebody pauses it', async () => {
    const { starter, upload, uploads, saves, there } = await portal(60);
    await starter.look();
    uploads.mockImplementationOnce((...file) => {
      starter.stop();
      expect(starter.getState().phase).toBe('stopping');
      return upload(...file);
    });
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'incomplete', error: null });
    expect(saves).toHaveBeenCalledOnce();
    expect(there()).toBe(24);
  });

  it('leaves alone what an administrator has changed or deleted', async () => {
    const { workspace, starter, saves } = await portal(4, [picture('p000', { name: words('my own ball') }), picture('p001')]);
    await workspace.remove([{ kind: 'resource', id: 'p001' }]);
    workspace.backend.removed = async () => [{ kind: 'resource', id: 'p001', name: 'p001', removedAt: '2026-01-02T00:00:00.000Z' }];
    await starter.look();
    expect(starter.getState().missing.map(({ id }) => id)).toEqual(['p002', 'p003']);
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'complete', share: 1 });
    expect(saves.mock.calls.flatMap(([items]) => items.map(({ id }) => id))).toEqual(['p002', 'p003']);
    expect(workspace.library.resource('p000')).toMatchObject({ name: words('my own ball'), status: 'draft', version: 1 });
    expect(workspace.library.resource('p001')).toBeUndefined();
  });

  it('does not bring back what somebody deletes while the rest is on its way', async () => {
    const { workspace, starter, uploads, upload, saves, there } = await portal(60);
    const gone: { kind: 'resource'; id: string; name: string; removedAt: string }[] = [];
    workspace.backend.removed = async () => gone;
    await starter.look();
    uploads.mockImplementation(async (...file) => {
      // The first portion is there, and the administrator does not like one of its pictures. A colleague was faster with one of the next.
      if (uploads.mock.calls.length === 30) {
        await workspace.remove([{ kind: 'resource', id: 'p003' }]);
        for (const id of ['p003', 'p040']) gone.push({ kind: 'resource', id, name: id, removedAt: '2026-01-02T00:00:00.000Z' });
      }
      return upload(...file);
    });
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'complete', error: null });
    const saved = saves.mock.calls.flatMap(([items]) => items.map(({ id }) => id));
    expect(saved.filter((id) => id === 'p003')).toHaveLength(1);
    expect(saved).not.toContain('p040');
    expect(workspace.library.resource('p003')).toBeUndefined();
    expect(there()).toBe(58);
  });

  it('goes on around something that somebody else adds at the same time', async () => {
    const { workspace, starter, save, saves, there } = await portal(5);
    await starter.look();
    saves.mockImplementationOnce(async (items) => {
      await save([picture('p002', { name: words('hers') })]);
      return save(items);
    });
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'complete', error: null });
    expect(there()).toBe(5);
    expect(workspace.library.resource('p002')).toMatchObject({ name: words('hers') });
  });

  it('stops with the reason when the server refuses', async () => {
    const { starter, saves, there } = await portal(5);
    await starter.look();
    saves.mockRejectedValue(new AdminError('invalid', 'no'));
    await starter.start();
    expect(starter.getState()).toMatchObject({ phase: 'incomplete', error: { code: 'invalid' }, hasAdded: false });
    expect(there()).toBe(0);
  });

  it('says so when this portal has no collection, and asks again when it could not be read', async () => {
    const { starter, sources } = await portal(1);
    sources.readCollection.mockResolvedValueOnce(null);
    await starter.look();
    expect(starter.getState().phase).toBe('none');
    sources.readCollection.mockRejectedValueOnce(offline());
    await starter.look();
    expect(starter.getState()).toMatchObject({ error: { code: 'offline' } });
    await starter.look();
    expect(starter.getState()).toMatchObject({ phase: 'incomplete', error: null });
  });
});
