import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contentPaths, CORE_PACK_ID } from '../schema/index.ts';
import { StorageFullError } from '../storage/errors.ts';
import { CONTENT_KEYS } from './keys.ts';
import {
  bytesOf,
  core,
  createDevice,
  createTestServer,
  guardStorage,
  pack,
  picture,
  picturesIn,
  starterOf,
  storedPictures,
  visiblePictures,
  type TestDevice,
  type TestServer,
} from './test-kit.ts';
import type { ContentManager, DownloadJob } from './types.ts';

const NEW_ANIMALS = Array.from({ length: 10 }, (_, index) => `animal${index}`);

let server: TestServer;
let device: TestDevice;
/** Ships with a cow and a hen. The server has ten new animals in the core pack, and a farm. */
beforeEach(async () => {
  server = await createTestServer();
  device = createDevice(server, { starter: starterOf(await server.publish([await core(['cow', 'hen'])])) });
  await server.publish([await core(['cow', 'hen', ...NEW_ANIMALS]), await pack('farm', ['cow', 'pig', 'goat'])]);
  server.requests = [];
});

const oldAnimals = { [CORE_PACK_ID]: ['cow', 'hen'] };
const allAnimals = { [CORE_PACK_ID]: [...NEW_ANIMALS, 'cow', 'hen'] };
const answer = (path: string) => new Response(server.files.get(path));
const isPicture = (path: string) => picturesIn([path]).length > 0;

/** From now on the server delivers this many pictures, and then nothing more. */
function deliverOnly(count: number, afterwards: () => Response | Promise<Response> = () => new Promise(() => {})) {
  let delivered = 0;
  server.trouble = (path) => (isPicture(path) && ++delivered > count ? afterwards() : undefined);
}
const waitFor = (app: ContentManager, isTrue: (job: DownloadJob | null) => boolean) =>
  vi.waitFor(() => expect(isTrue(app.getState().job)).toBe(true));

describe('installing', () => {
  it('downloads what is missing and nothing else, then puts it into use', async () => {
    const app = await device.open();
    await app.check();
    server.requests = [];
    expect(await app.install([CORE_PACK_ID, 'farm'])).toBe(true);
    // The cow is part of the app, and shared by both packs.
    expect(picturesIn(server.requests).sort()).toEqual([...NEW_ANIMALS, 'goat', 'pig']);
    expect(server.requests).toHaveLength(12);
    expect(await visiblePictures(app)).toEqual({ ...allAnimals, farm: ['cow', 'goat', 'pig'] });
    expect(app.getState()).toMatchObject({ release: 2, job: null, error: null, canRollback: true, offer: { updates: [], available: [] } });
    expect(app.getState().installed).toMatchObject([{ source: 'online', release: 2 }, { source: 'online', release: 2 }]);
    expect(await visiblePictures(await device.open())).toEqual({ ...allAnimals, farm: ['cow', 'goat', 'pig'] });
  });

  it('switches in a single transaction', async () => {
    const writes: unknown[][] = [];
    const storage = guardStorage(device.storage, (call, [ops]) => {
      if (call === 'atomic') writes.push(ops as unknown[]);
      else if (/\.(put|putMany|delete|deleteMany|clear|set)$/.test(call) && !call.startsWith('blobs.')) throw new Error(`Unexpected ${call}`);
    });
    const app = await device.open({ storage });
    await app.install([CORE_PACK_ID, 'farm']);
    const touching = writes.filter((ops) => ops.some((op) => 'store' in (op as object)));
    expect(touching).toHaveLength(1);
    expect(touching[0]).toMatchObject([
      { store: 'previousPacks', put: { id: CORE_PACK_ID, summary: { version: 1 } } },
      { store: 'packs', put: { id: CORE_PACK_ID, summary: { version: 2 } } },
      { store: 'packs', put: { id: 'farm' } },
      { kv: CONTENT_KEYS.trial },
      { kv: CONTENT_KEYS.register },
      { kv: CONTENT_KEYS.job, value: undefined },
    ]);
  });

  it('downloads four files at a time', async () => {
    let [active, most] = [0, 0];
    server.trouble = async (path) => {
      if (isPicture(path)) {
        most = Math.max(most, ++active);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active -= 1;
      }
      return answer(path);
    };
    await (await device.open()).install([CORE_PACK_ID]);
    expect(most).toBe(4);
  });

  it('shows its progress, which only goes forward', async () => {
    const app = await device.open();
    await app.check();
    const jobs: DownloadJob[] = [];
    app.subscribe(() => {
      const { job } = app.getState();
      if (job) jobs.push(job);
    });
    server.trouble = async (path) => {
      await new Promise((resolve) => setTimeout(resolve, 120));
      return answer(path);
    };
    await app.install([CORE_PACK_ID]);
    const known = jobs.filter(({ totalBytes }) => totalBytes > 0);
    const done = known.map(({ doneBytes }) => doneBytes);
    expect(done).toEqual(done.toSorted((a, b) => a - b));
    expect(new Set(done).size).toBeGreaterThan(2);
    for (const job of known) expect(job).toMatchObject({ packIds: [CORE_PACK_ID], status: 'downloading', totalBytes: 1000, totalFiles: 10 });
    expect(app.getState().job).toBeNull();
  });

  it('shows the end of a download together with what it has brought, also on a slow device', async () => {
    // Everything is written, and then the device needs long to look at its files again.
    let isWritten = false;
    const storage = guardStorage(device.storage, async (call, [ops]) => {
      if (call === 'atomic') isWritten = (ops as object[]).some((op) => 'store' in op);
      else if (call === 'blobs.list' && isWritten) await new Promise((resolve) => setTimeout(resolve, 150));
    });
    const app = await device.open({ storage });
    await app.check();
    const before = app.getState().installed;
    const ends: boolean[] = [];
    app.subscribe(() => {
      const { job, installed } = app.getState();
      if (!job) ends.push(installed !== before);
    });
    expect(await app.install([CORE_PACK_ID])).toBe(true);
    expect(ends).not.toEqual([]);
    expect(ends).not.toContain(false);
  });

  it('is harmless for an empty list and for what is there already', async () => {
    const app = await device.open();
    expect(await app.install([])).toBe(true);
    await app.install(['farm']);
    const before = app.getState();
    server.requests = [];
    expect(await app.install(['farm'])).toBe(true);
    expect(app.getState()).toBe(before);
    expect(server.requests).toEqual([]);
  });

  it('says so when it cannot do it', async () => {
    const app = await device.open();
    await expect(app.install(['farm', 'atlantis'])).rejects.toMatchObject({ code: 'not-found' });
    expect(app.getState().job).toBeNull();
    server.trouble = () => Promise.reject(new TypeError('Failed to fetch'));
    await expect((await device.open()).install(['farm'])).rejects.toMatchObject({ code: 'offline' });
    await expect((await device.open({ client: null })).install(['farm'])).rejects.toMatchObject({ code: 'offline' });
  });

  it('refuses a pack that needs a newer app, before anything is downloaded', async () => {
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig'], { requires: { app: '3.0.0' } })]);
    const app = await device.open();
    await app.check();
    server.requests = [];
    await expect(app.install(['farm'])).rejects.toMatchObject({ code: 'incompatible' });
    expect(server.requests).toEqual([]);
    expect(app.getState().job).toBeNull();
  });

  it('brings back old content that was published again', async () => {
    const good = await server.publish([await core(['cow', 'hen', 'pig'])]);
    const app = await device.open();
    await app.install([CORE_PACK_ID]);
    await server.publish([await core(['cow/broken'])]);
    await app.check();
    await app.install([CORE_PACK_ID]);
    const { release } = await server.publish(good.manifests);
    expect(release).toMatchObject({ release: 5, packs: [{ version: 5 }] });
    server.requests = [];
    await app.check();
    expect(app.getState().offer).toMatchObject({ updates: [{ downloadBytes: 0 }] });
    await app.install([CORE_PACK_ID]);
    // All of it is still on the device.
    expect(picturesIn(server.requests)).toEqual([]);
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen', 'pig'] });
    expect(app.getState().release).toBe(5);
  });
});

describe('interruptions', () => {
  it('downloads only the rest after a restart in the middle', async () => {
    const first = await device.open();
    deliverOnly(5);
    void first.install([CORE_PACK_ID]);
    await vi.waitFor(async () => expect(await device.storage.blobs.list()).toHaveLength(6));
    const arrived = await storedPictures(device.storage);
    expect(arrived).toHaveLength(5);

    server.trouble = null;
    const app = await device.open();
    expect(app.getState().job).toEqual({ packIds: [CORE_PACK_ID], status: 'paused', doneBytes: 500, totalBytes: 1000, doneFiles: 5, totalFiles: 10 });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    server.requests = [];
    expect(await app.resume()).toBe(true);
    expect(picturesIn(server.requests).sort()).toEqual(NEW_ANIMALS.filter((name) => !arrived.includes(name)));
    // Not even the manifest was needed again.
    expect(server.requests).toHaveLength(5);
    expect(await visiblePictures(app)).toEqual(allAnimals);
    expect((await device.open()).getState().job).toBeNull();
  });

  it('goes on in the same way when it is asked to install once more', async () => {
    const first = await device.open();
    deliverOnly(3);
    void first.install([CORE_PACK_ID]);
    await vi.waitFor(async () => expect(await storedPictures(device.storage)).toHaveLength(3));
    server.trouble = null;
    const app = await device.open();
    server.requests = [];
    expect(await app.install([CORE_PACK_ID])).toBe(true);
    expect(picturesIn(server.requests)).toHaveLength(7);
    expect(app.getState().job).toBeNull();
  });

  it('can be paused and resumed', async () => {
    const app = await device.open();
    deliverOnly(4);
    const installing = app.install([CORE_PACK_ID]);
    await waitFor(app, (job) => job?.doneFiles === 4);
    await app.pause();
    expect(await installing).toBe(false);
    expect(app.getState()).toMatchObject({ job: { status: 'paused', doneBytes: 400, totalBytes: 1000 }, error: null });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    server.trouble = null;
    server.requests = [];
    expect(await app.resume()).toBe(true);
    expect(picturesIn(server.requests)).toHaveLength(6);
    expect(await visiblePictures(app)).toEqual(allAnimals);
    // Nothing is left to do.
    expect(await app.resume()).toBe(true);
  });

  it('counts complete files only, because the rest of a file has to come again', async () => {
    const app = await device.open();
    deliverOnly(4, () => new Response(new ReadableStream({ start: (controller) => controller.enqueue(new Uint8Array(60)) })));
    const installing = app.install([CORE_PACK_ID]);
    await waitFor(app, (job) => job?.doneBytes === 400 + 4 * 60);
    await app.pause();
    expect(await installing).toBe(false);
    expect(app.getState().job).toMatchObject({ status: 'paused', doneFiles: 4, doneBytes: 400, totalBytes: 1000 });
  });

  it('can be resumed while it is still being paused', async () => {
    const app = await device.open();
    deliverOnly(4);
    const installing = app.install([CORE_PACK_ID]);
    await waitFor(app, (job) => job?.doneFiles === 4);
    server.trouble = null;
    const pausing = app.pause();
    const resuming = app.resume();
    await pausing;
    expect([await installing, await resuming]).toEqual([false, true]);
    expect(await visiblePictures(app)).toEqual(allAnimals);
  });

  it('can be cancelled, which gives the space back', async () => {
    const app = await device.open();
    await app.install(['farm']);
    deliverOnly(4);
    const installing = app.install([CORE_PACK_ID]);
    await waitFor(app, (job) => job?.doneFiles === 4);
    await app.cancel();
    expect(await installing).toBe(false);
    expect(app.getState()).toMatchObject({ job: null, error: null, offer: { updates: [{ downloadBytes: 1000 }] } });
    expect(await storedPictures(device.storage)).toEqual(['goat', 'pig']);
    expect(await visiblePictures(app)).toEqual({ ...oldAnimals, farm: ['cow', 'goat', 'pig'] });
    expect((await device.open()).getState().job).toBeNull();
  });

  it('can be cancelled in the moment it is asked for, and started again right away', async () => {
    const app = await device.open();
    await app.check();
    const installing = app.install([CORE_PACK_ID]);
    const cancelling = app.cancel();
    const again = app.install([CORE_PACK_ID]);
    await cancelling;
    expect([await installing, await again]).toEqual([false, true]);
    expect(await visiblePictures(app)).toEqual(allAnimals);
  });

  it('waits when the connection breaks, and tells why', async () => {
    const app = await device.open();
    deliverOnly(6, () => Promise.reject(new TypeError('Failed to fetch')));
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ code: 'offline' });
    expect(app.getState()).toMatchObject({ error: { code: 'offline' }, job: { status: 'paused', doneFiles: 6, doneBytes: 600 } });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    await expect(app.resume()).rejects.toMatchObject({ code: 'offline' });
    server.trouble = null;
    server.requests = [];
    expect(await app.resume()).toBe(true);
    expect(picturesIn(server.requests)).toHaveLength(4);
    expect(app.getState()).toMatchObject({ error: null, job: null });
  });

  it('forgets a paused version when there is a newer one', async () => {
    const app = await device.open();
    deliverOnly(6);
    const installing = app.install([CORE_PACK_ID, 'farm']);
    await waitFor(app, (job) => job?.doneFiles === 6);
    await app.pause();
    await installing;
    server.trouble = null;
    await server.publish([await core([...NEW_ANIMALS, 'fox']), await pack('farm', ['cow', 'pig', 'goat'])]);
    await app.check();
    server.requests = [];
    await app.install([CORE_PACK_ID]);
    // What had arrived is still useful.
    expect(picturesIn(server.requests).length).toBeLessThanOrEqual(6);
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: [...NEW_ANIMALS, 'fox'] });
    expect(app.getState().job).toMatchObject({ packIds: ['farm'], status: 'paused' });
    expect(await app.resume()).toBe(true);
    expect(app.getState().installed.map(({ id }) => id)).toEqual([CORE_PACK_ID, 'farm']);
  });
});

describe('damage', () => {
  it('refuses a corrupted file and keeps the old content', async () => {
    const path = contentPaths.file((await picture('animal4')).hash);
    server.files.set(path, bytesOf(await picture('virus')));
    const app = await device.open();
    await expect(app.install([CORE_PACK_ID, 'farm'])).rejects.toMatchObject({ code: 'damaged' });
    expect(app.getState()).toMatchObject({ error: { code: 'damaged' }, job: { status: 'paused' }, canRollback: false });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    expect(await storedPictures(device.storage)).not.toContain('animal4');
    // Repaired on the server, it can go on.
    server.files.set(path, bytesOf(await picture('animal4')));
    expect(await app.resume()).toBe(true);
    expect(await visiblePictures(app)).toMatchObject(allAnimals);
  });

  it('notices a stored file that was cut off, and downloads it again', async () => {
    const app = await device.open();
    deliverOnly(5);
    const installing = app.install([CORE_PACK_ID]);
    await waitFor(app, (job) => job?.doneFiles === 5);
    await app.pause();
    await installing;
    const [name] = await storedPictures(device.storage);
    const file = await picture(name);
    await device.storage.blobs.put(file.hash, { bytes: bytesOf(file).slice(0, 30), mime: file.mime });
    server.trouble = null;
    server.requests = [];
    await app.resume();
    expect(picturesIn(server.requests)).toContain(name);
    expect(await visiblePictures(app)).toEqual(allAnimals);
  });

  it('gives up on a storage that forgets what it was given', async () => {
    const { hash } = await picture('animal3');
    const storage = guardStorage(device.storage, async (call, [other]) => {
      if (call === 'blobs.list') await device.storage.blobs.delete([hash]);
      else if (call === 'blobs.put' && other === hash) expect(picturesIn(server.requests)).toContain('animal3');
    });
    const app = await device.open({ storage });
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ code: 'unexpected' });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
  });
});

describe('a full device', () => {
  it('keeps the old content and gets its space back', async () => {
    let room = 1500;
    const storage = guardStorage(device.storage, (call, [, blob]) => {
      if (call === 'blobs.put' && (room -= (blob as { bytes: Uint8Array }).bytes.byteLength) < 0) throw new StorageFullError();
    });
    // Only the pictures count. Manifests are larger here than in real life.
    const app = await device.open({ storage: guardStorage(storage, (call, [, blob]) => {
      if (call === 'blobs.put' && (blob as { mime: string }).mime === 'application/json') room += (blob as { bytes: Uint8Array }).bytes.byteLength;
    }) });
    room = 450;
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ name: 'ContentError', code: 'storage-full' });
    expect(app.getState()).toMatchObject({ error: { code: 'storage-full' }, job: null, offer: { updates: [{ compatible: true }] } });
    expect(await device.storage.blobs.list()).toEqual([]);
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    // Somebody made room.
    room = 10_000;
    expect(await app.install([CORE_PACK_ID])).toBe(true);
    expect(await visiblePictures(await device.open({ storage }))).toEqual(allAnimals);
  });

  it('is noticed before the download, where the platform tells how much room there is', async () => {
    const storage = { ...device.storage, estimate: async () => ({ usage: 9_100, quota: 10_000 }) };
    const app = await device.open({ storage });
    await app.check();
    server.requests = [];
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ code: 'storage-full' });
    expect(server.requests).toEqual([]);
    expect(await device.storage.blobs.list()).toEqual([]);
    expect(await app.install(['farm'])).toBe(true);
  });

  it('can also happen in the very last step', async () => {
    const storage = guardStorage(device.storage, (call, [ops]) => {
      if (call === 'atomic' && (ops as object[]).some((op) => 'store' in op && 'put' in op)) throw new StorageFullError();
    });
    const app = await device.open({ storage });
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ code: 'storage-full' });
    expect(app.getState()).toMatchObject({ job: null, canRollback: false });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    expect(await visiblePictures(await device.open())).toEqual(oldAnimals);
    expect(await device.storage.blobs.list()).toEqual([]);
  });
});

describe('two things at once', () => {
  it('downloads once when somebody clicks twice', async () => {
    const app = await device.open();
    const results = await Promise.all([app.install([CORE_PACK_ID]), app.install([CORE_PACK_ID]), app.install([CORE_PACK_ID])]);
    expect(results).toEqual([true, true, true]);
    expect(picturesIn(server.requests)).toHaveLength(10);
    expect(new Set(server.requests).size).toBe(server.requests.length);
    expect((await device.storage.docs('previousPacks').getAll()).map(({ summary }) => summary.version)).toEqual([1]);
  });

  it('installs different packs one after the other', async () => {
    const app = await device.open();
    await Promise.all([app.install(['farm']), app.install([CORE_PACK_ID]), app.install([CORE_PACK_ID, 'farm'])]);
    expect(await visiblePictures(app)).toEqual({ ...allAnimals, farm: ['cow', 'goat', 'pig'] });
    expect(new Set(server.requests).size).toBe(server.requests.length);
    expect(app.getState().job).toBeNull();
  });

  it('is updated once more when a newer version appears during the download', async () => {
    const app = await device.open();
    deliverOnly(5);
    const first = app.install([CORE_PACK_ID]);
    await waitFor(app, (job) => job?.doneFiles === 5);
    await server.publish([await core(['cow', 'hen', 'fox'])]);
    await app.check();
    const second = app.install([CORE_PACK_ID]);
    await app.pause();
    server.trouble = null;
    await Promise.all([first, second]);
    await app.install([CORE_PACK_ID]);
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'fox', 'hen'] });
    await app.rollback();
    expect(await visiblePictures(app)).toEqual(oldAnimals);
  });
});

describe('going back', () => {
  it('restores the content before the update, without a connection', async () => {
    const app = await device.open();
    await app.install([CORE_PACK_ID]);
    server.trouble = () => Promise.reject(new TypeError('Failed to fetch'));
    expect(await app.rollback()).toBe(true);
    expect(app.getState()).toMatchObject({ canRollback: false, release: 1, error: null });
    expect(await visiblePictures(app)).toEqual(oldAnimals);
    expect(await app.rollback()).toBe(false);
    expect(await visiblePictures(await device.open())).toEqual(oldAnimals);
  });

  it('does not bring the same update back by itself, but on request', async () => {
    const app = await device.open();
    await app.install([CORE_PACK_ID]);
    await app.rollback();
    expect(app.getState().offer).toMatchObject({ updates: [], rolledBack: [{ summary: { id: CORE_PACK_ID }, downloadBytes: 0 }] });
    const next = await device.open();
    expect(await next.check()).toMatchObject({ updates: [], rolledBack: [{ summary: { id: CORE_PACK_ID } }] });
    server.requests = [];
    expect(await next.install([CORE_PACK_ID])).toBe(true);
    expect(server.requests).toEqual([]);
    expect(await visiblePictures(next)).toEqual(allAnimals);
  });

  it('takes back one update after the other', async () => {
    const app = await device.open();
    await app.install(['farm']);
    await server.publish([await core(['cow', 'hen', ...NEW_ANIMALS]), await pack('farm', ['duck'])]);
    await app.check();
    await app.install([CORE_PACK_ID]);
    // The new farm has a previous version only when the old one has proven itself.
    const later = await device.open();
    await later.install(['farm']);
    expect(await visiblePictures(later)).toEqual({ ...allAnimals, farm: ['duck'] });
    await later.rollback();
    expect(await visiblePictures(later)).toEqual({ ...allAnimals, farm: ['cow', 'goat', 'pig'] });
    expect(later.getState().canRollback).toBe(true);
    await later.rollback();
    expect(await visiblePictures(later)).toEqual({ ...oldAnimals, farm: ['cow', 'goat', 'pig'] });
    expect(later.getState().canRollback).toBe(false);
  });
});
