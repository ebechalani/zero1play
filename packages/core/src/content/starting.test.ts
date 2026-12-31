import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contentPaths, CORE_PACK_ID } from '../schema/index.ts';
import { StorageFullError } from '../storage/errors.ts';
import { CONTENT_KEYS } from './keys.ts';
import { stableBytes } from './stable-json.ts';
import {
  core,
  createDevice,
  createTestServer,
  guardStorage,
  loseDocument,
  pack,
  picturesIn,
  starterOf,
  storedPictures,
  visiblePictures,
  type TestServer,
} from './test-kit.ts';

let server: TestServer;
beforeEach(async () => {
  server = await createTestServer();
});

/** An app that ships with a cow and a hen. */
async function appWithStarter() {
  const starter = starterOf(await server.publish([await core(['cow', 'hen'])]));
  return { starter, device: createDevice(server, { starter }) };
}

describe('starting', () => {
  it('shows an empty library when there is nothing at all', async () => {
    const app = createDevice(server).start();
    expect(app.getState()).toMatchObject({ ready: false, installed: [] });
    await app.load();
    expect(app.getState()).toEqual({
      ready: true, release: 0, installed: [], offer: null, job: null, lastCheckedAt: null, error: null, canRollback: false,
    });
  });

  it('uses the collection inside the app without copying it', async () => {
    const { device } = await appWithStarter();
    const app = await device.open();
    expect(app.getState()).toMatchObject({ ready: true, release: 1, installed: [{ id: CORE_PACK_ID, source: 'starter' }], canRollback: false });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
    expect(await device.storage.docs('packs').getAll()).toEqual([]);
    expect(await device.storage.blobs.list()).toEqual([]);
  });

  it('prefers newer content that was downloaded', async () => {
    const { device } = await appWithStarter();
    await server.publish([await core(['cow', 'hen', 'pig'])]);
    await (await device.open()).install([CORE_PACK_ID]);
    const app = await device.open();
    expect(app.getState()).toMatchObject({ release: 2, installed: [{ source: 'online' }] });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen', 'pig'] });
  });

  it('prefers the collection of a new app version when that is newer, and frees the space', async () => {
    const { device } = await appWithStarter();
    const second = await server.publish([await core(['cow', 'hen', 'pig'])]);
    await (await device.open()).install([CORE_PACK_ID]);
    // The new app comes with the same content that was downloaded.
    const app = await device.open({ starter: starterOf(second) });
    expect(app.getState()).toMatchObject({ release: 2, installed: [{ source: 'starter' }], canRollback: false });
    await app.cleanUp();
    expect(await device.storage.docs('packs').getAll()).toEqual([]);
    expect(await device.storage.docs('previousPacks').getAll()).toEqual([]);
    expect(await device.storage.blobs.list()).toEqual([]);

    const third = await server.publish([await core(['cow', 'hen', 'pig', 'fox'])]);
    const newest = await device.open({ starter: starterOf(third) });
    expect(await visiblePictures(newest)).toEqual({ [CORE_PACK_ID]: ['cow', 'fox', 'hen', 'pig'] });
  });

  describe('with packs inside the app', () => {
    const themed = (...extra: string[]) => Promise.all([core(['cow', 'hen']), pack('sea', ['whale', 'cow', ...extra]), pack('zoo', ['lion'])]);

    it('has them from the start, without copying them', async () => {
      const device = createDevice(server, { starter: starterOf(await server.publish(await themed()), 'sea', 'zoo') });
      const app = await device.open();
      expect(app.getState().installed.map(({ id, source }) => [id, source])).toEqual([[CORE_PACK_ID, 'starter'], ['sea', 'starter'], ['zoo', 'starter']]);
      expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'], sea: ['cow', 'whale'], zoo: ['lion'] });
      expect((await app.packFiles('sea')).files.size).toBe(2);
      expect(await app.check()).toMatchObject({ updates: [], available: [] });
      await app.cleanUp();
      expect(await device.storage.docs('packs').getAll()).toEqual([]);
      expect(await device.storage.blobs.list()).toEqual([]);
    });

    it('updates them and goes back, but never loses them', async () => {
      const device = createDevice(server, { starter: starterOf(await server.publish(await themed()), 'sea', 'zoo') });
      const app = await device.open();
      await server.publish(await themed('fish'));
      expect((await app.check())!.updates.map(({ summary }) => summary.id)).toEqual(['sea']);
      await app.install(['sea']);
      expect((await visiblePictures(await device.open())).sea).toEqual(['cow', 'fish', 'whale']);
      const next = await device.open();
      expect([next.isInApp(CORE_PACK_ID), next.isInApp('sea'), next.isInApp('moon')]).toEqual([true, true, false]);
      await expect(next.remove('sea')).rejects.toThrow(/part of the app/);
      expect(await next.rollback()).toBe(true);
      expect(await visiblePictures(next)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'], sea: ['cow', 'whale'], zoo: ['lion'] });
      await next.cleanUp();
      expect(await device.storage.docs('packs').getAll()).toEqual([]);
      expect(await storedPictures(device.storage)).toEqual([]);
    });

    it('lets go of the downloaded ones when a new version of the app brings them along', async () => {
      const first = await server.publish(await themed());
      const device = createDevice(server, { starter: starterOf(first) });
      await (await device.open()).install(['sea', 'zoo']);
      const app = await device.open({ starter: starterOf(await server.publish(await themed('fish')), 'sea') });
      expect(app.getState().installed.map(({ id, source }) => [id, source])).toEqual([[CORE_PACK_ID, 'starter'], ['sea', 'starter'], ['zoo', 'online']]);
      await app.cleanUp();
      expect(await storedPictures(device.storage)).toEqual(['lion']);
      expect((await visiblePictures(app)).sea).toEqual(['cow', 'fish', 'whale']);
    });

    it('leaves out what this version of the app cannot play', async () => {
      const release = await server.publish([await core(['cow']), await pack('sea', ['whale'], { requires: { app: '2.0.0' } }), await pack('zoo', ['lion'])]);
      const app = await createDevice(server, { starter: starterOf(release, 'sea', 'zoo') }).open();
      expect(app.getState().installed.map(({ id }) => id)).toEqual([CORE_PACK_ID, 'zoo']);
    });
  });

  it('lists the core pack first', async () => {
    await server.publish([await pack('a-farm', ['pig']), await pack('zoo', ['lion']), await core(['cow'])]);
    const app = await createDevice(server).open();
    await app.install(['zoo', CORE_PACK_ID, 'a-farm']);
    expect(app.getState().installed.map(({ id }) => id)).toEqual([CORE_PACK_ID, 'a-farm', 'zoo']);
  });

  it('gives the same state until something changes, and then tells everybody', async () => {
    const { device } = await appWithStarter();
    const app = await device.open();
    const [one, two] = [vi.fn(), vi.fn()];
    app.subscribe(one);
    const unsubscribe = app.subscribe(two);
    const before = app.getState();
    await Promise.all([app.load(), app.confirmHealthy(), app.install([]), app.pause(), app.resume(), app.cancel(), app.cleanUp()]);
    expect(app.getState()).toBe(before);
    expect(one).not.toHaveBeenCalled();
    unsubscribe();
    await app.check();
    expect(app.getState()).not.toBe(before);
    expect(app.getState().installed).toBe(before.installed);
    expect(one).toHaveBeenCalled();
    expect(two).not.toHaveBeenCalled();
  });

  it('starts by itself when something else is asked first', async () => {
    const { device } = await appWithStarter();
    expect((await device.start().storageReport()).packs).toEqual([{ id: CORE_PACK_ID, bytes: 0 }]);
    const app = device.start();
    expect((await app.packFiles(CORE_PACK_ID)).files.size).toBe(2);
    expect(app.getState().ready).toBe(true);
  });
});

describe('after an update', () => {
  /** A device whose core pack was just updated from ['cow', 'hen'] to ['cow/broken']. */
  async function updated() {
    const { device, starter } = await appWithStarter();
    await server.publish([await core(['cow/broken'])]);
    const app = await device.open();
    await app.install([CORE_PACK_ID]);
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow/broken'] });
    return { device, starter };
  }

  it('keeps it once the app has started well', async () => {
    const { device } = await updated();
    for (let day = 0; day < 3; day++) expect(await visiblePictures(await device.open())).toEqual({ [CORE_PACK_ID]: ['cow/broken'] });
  });

  it('goes back when the first start did not get through', async () => {
    const { device } = await updated();
    await device.start().load();
    const app = await device.open();
    expect(app.getState()).toMatchObject({ error: { code: 'rolled-back' }, canRollback: false, release: 1 });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
    // It stays that way, and the message does not come back.
    const next = await device.open();
    expect(next.getState().error).toBeNull();
    expect(await visiblePictures(next)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });

  it('is not fooled by the session that installed it, which was started with the old content', async () => {
    const { device } = await updated();
    const app = await device.open();
    await server.publish([await core(['cow/worse'])]);
    await app.check();
    await app.install([CORE_PACK_ID]);
    await app.confirmHealthy();
    await device.start().load();
    expect(await visiblePictures(await device.open())).toEqual({ [CORE_PACK_ID]: ['cow/broken'] });
  });

  it('gives the update a second chance, but not at once and not a third one', async () => {
    const { device } = await updated();
    await device.start().load();
    // This session is for using the app, not for the next experiment.
    const offer = await (await device.open()).check();
    expect(offer).toMatchObject({ updates: [], rolledBack: [{ summary: { id: CORE_PACK_ID }, downloadBytes: 0 }] });
    const app = await device.open();
    expect(await app.check()).toMatchObject({ updates: [{ summary: { id: CORE_PACK_ID } }], rolledBack: [] });
    await app.install([CORE_PACK_ID]);
    await device.start().load();
    await device.open();
    const later = await device.open();
    expect(await later.check()).toMatchObject({ updates: [], rolledBack: [{ summary: { id: CORE_PACK_ID } }] });
    // A grown-up may still insist.
    expect(await later.install([CORE_PACK_ID])).toBe(true);
    // The next version is judged on its own.
    await server.publish([await core(['cow/fixed'])]);
    expect(await (await device.open()).check()).toMatchObject({ updates: [{ summary: { version: 3 } }], rolledBack: [] });
  });

  it('keeps the news about it through the checks of the same session', async () => {
    const { device } = await updated();
    await device.start().load();
    const app = await device.open();
    await app.check();
    expect(app.getState().error).toMatchObject({ code: 'rolled-back' });
  });

  it('says that it went back, whatever else goes wrong', async () => {
    const { device } = await updated();
    await device.start().load();
    const storage = guardStorage(device.storage, (call, [key]) => {
      if (call === 'kv.get' && key === CONTENT_KEYS.lastCheckedAt) throw new Error('The database is locked');
    });
    const app = await device.open({ storage });
    expect(app.getState().error).toMatchObject({ code: 'rolled-back' });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });

  it('forgets a paused download when a new version of the app brings something newer', async () => {
    const { device } = await appWithStarter();
    await server.publish([await core(['cow', 'hen', 'pig'])]);
    server.trouble = (path) => (picturesIn([path]).length > 0 ? new Response('', { status: 503 }) : undefined);
    await expect((await device.open()).install([CORE_PACK_ID])).rejects.toMatchObject({ code: 'offline' });
    expect((await device.open()).getState().job).toMatchObject({ packIds: [CORE_PACK_ID], status: 'paused' });
    const newest = starterOf(await server.publish([await core(['cow', 'hen', 'fox'])]));
    const app = await device.open({ starter: newest });
    expect(app.getState().job).toBeNull();
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'fox', 'hen'] });
  });

  it('also takes back a pack that was added', async () => {
    const { device } = await appWithStarter();
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig'])]);
    await (await device.open()).install(['farm']);
    await device.start().load();
    expect(await visiblePictures(await device.open())).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });

  it('goes back over several updates to the last content that has worked', async () => {
    const { device } = await appWithStarter();
    const app = await device.open();
    for (const name of ['cow/2', 'cow/3', 'cow/4']) {
      await server.publish([await core([name])]);
      await app.check();
      await app.install([CORE_PACK_ID]);
    }
    await device.start().load();
    expect(await visiblePictures(await device.open())).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });

  it('goes back to the collection inside the app when that is newer by now', async () => {
    const { device } = await updated();
    const third = await server.publish([await core(['cow/fixed'])]);
    await (await device.open()).install([CORE_PACK_ID]);
    await device.start().load();
    // While it was broken, somebody installed a new version of the app.
    const app = await device.open({ starter: starterOf(third) });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow/fixed'] });
    expect(app.getState().installed[0].source).toBe('starter');
  });
});

describe('when storage makes trouble', () => {
  it('goes back even when that cannot be written down, and does so later', async () => {
    const { device } = await appWithStarter();
    await server.publish([await core(['cow/broken'])]);
    await (await device.open()).install([CORE_PACK_ID]);
    await device.start().load();
    let isFull = true;
    const storage = guardStorage(device.storage, (call) => {
      if (isFull && call === 'atomic') throw new StorageFullError();
    });
    for (let start = 0; start < 2; start++) {
      const app = await device.open({ storage });
      expect(app.getState().error).toMatchObject({ code: 'rolled-back' });
      expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
    }
    const app = await device.open({ storage });
    isFull = false;
    await app.check();
    expect(await device.storage.docs('packs').getAll()).toEqual([]);
    expect(await device.storage.kv.get(CONTENT_KEYS.trial)).toBeUndefined();
  });

  it('starts with the collection inside the app when nothing can be read', async () => {
    const { device } = await appWithStarter();
    await server.publish([await core(['cow', 'pig'])]);
    await (await device.open()).install([CORE_PACK_ID]);
    const broken = guardStorage(device.storage, () => {
      throw new Error('The database is locked');
    });
    const app = device.start({ storage: broken });
    await app.load();
    expect(app.getState()).toMatchObject({ ready: true, installed: [{ source: 'starter' }], error: { code: 'unexpected', message: 'The database is locked' } });
    // Nothing was lost by that.
    expect(await visiblePictures(await device.open())).toEqual({ [CORE_PACK_ID]: ['cow', 'pig'] });
  });

  it('says so when the list of packs cannot be read, even if none is expected there', async () => {
    const { device } = await appWithStarter();
    const storage = guardStorage(device.storage, (call) => {
      if (call === 'packs.getAll') throw new Error('The database is locked');
    });
    const app = await device.open({ storage });
    expect(app.getState()).toMatchObject({ installed: [{ source: 'starter' }], error: { code: 'unexpected', message: 'The database is locked' } });
  });

  it('ignores what it cannot understand', async () => {
    const { device } = await appWithStarter();
    await device.storage.docs('packs').put({ id: 'hologram', shape: 'round' } as never);
    for (const key of Object.values(CONTENT_KEYS)) await device.storage.kv.set(key, { packIds: 7 });
    const app = await device.open();
    expect(app.getState()).toMatchObject({ ready: true, error: null, job: null, installed: [{ id: CORE_PACK_ID }] });
  });

  it('does not use a pack that needs a newer app, after an older one was installed', async () => {
    const starter = starterOf(await server.publish([await core(['cow'])]));
    await server.publish([await core(['cow', 'robot'], { requires: { app: '2.0.0' } })]);
    const device = createDevice(server, { starter });
    await (await device.open({ appVersion: '2.0.0' })).install([CORE_PACK_ID]);
    const app = await device.open({ appVersion: '1.9.0' });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow'] });
    // Its files stay for the day the newer app is back.
    await app.cleanUp();
    expect(await storedPictures(device.storage)).toEqual(['robot']);
    expect(await visiblePictures(await device.open({ appVersion: '2.0.0' }))).toEqual({ [CORE_PACK_ID]: ['cow', 'robot'] });
  });
});

describe('when a browser has lost a document', () => {
  /** A device with a zoo, which has been updated once. */
  async function deviceWithZoo() {
    const { device } = await appWithStarter();
    await server.publish([await core(['cow', 'hen', 'pig']), await pack('zoo', ['lion'])]);
    await (await device.open()).install([CORE_PACK_ID, 'zoo']);
    const { release } = await server.publish([await core(['cow', 'hen', 'pig']), await pack('zoo', ['lion', 'panda'])]);
    await (await device.open()).install(['zoo']);
    server.requests = [];
    return { device, manifestOfZoo: release.packs.find(({ id }) => id === 'zoo')!.manifest.hash };
  }
  const everything = { [CORE_PACK_ID]: ['cow', 'hen', 'pig'], zoo: ['lion', 'panda'] };

  it('makes it again without the internet, and nobody notices', async () => {
    const { device } = await deviceWithZoo();
    const storage = loseDocument(device.storage, 'packs', 'zoo');
    const before = await device.storage.docs('packs').getAll();
    const app = await device.open({ storage, client: null });
    expect(app.getState()).toMatchObject({ error: null, job: null, canRollback: true });
    expect(await visiblePictures(app)).toEqual(everything);
    expect(await storage.docs('packs').getAll()).toEqual(before);
  });

  it('does so on a full device, where the document cannot be written again', async () => {
    const { device } = await deviceWithZoo();
    const storage = guardStorage(loseDocument(device.storage, 'packs', 'zoo'), (call) => {
      if (call === 'packs.putMany') throw new StorageFullError();
    });
    for (let start = 0; start < 2; start++) expect(await visiblePictures(await device.open({ storage, client: null }))).toEqual(everything);
  });

  it('does so even when the document is gone without a trace', async () => {
    const { device } = await deviceWithZoo();
    await device.storage.docs('packs').clear();
    expect(await visiblePictures(await device.open({ client: null }))).toEqual(everything);
    expect(await device.storage.docs('packs').getAll()).toHaveLength(2);
  });

  it('still finds the way back after an update that does not start', async () => {
    const { device } = await deviceWithZoo();
    await device.start().load();
    const app = await device.open({ storage: loseDocument(device.storage, 'previousPacks', 'zoo') });
    expect(app.getState().error).toMatchObject({ code: 'rolled-back' });
    expect(await visiblePictures(app)).toEqual({ ...everything, zoo: ['lion'] });
  });

  it('downloads the list of files again when that is lost as well, but not the files', async () => {
    const { device, manifestOfZoo } = await deviceWithZoo();
    await device.storage.blobs.delete([manifestOfZoo]);
    const storage = loseDocument(device.storage, 'packs', 'zoo');
    for (let start = 0; start < 2; start++) {
      const app = await device.open({ storage });
      expect(app.getState()).toMatchObject({ error: null, installed: [{ id: CORE_PACK_ID }], job: { packIds: ['zoo'], status: 'paused' } });
      // At the moment nobody knows which of the files belong to it.
      expect(await app.cleanUp()).toEqual({ files: 0, bytes: 0 });
    }
    const app = await device.open({ storage });
    expect(await app.resume()).toBe(true);
    expect(server.requests).toEqual([contentPaths.file(manifestOfZoo)]);
    expect(await visiblePictures(app)).toEqual(everything);
    expect(await visiblePictures(await device.open({ storage }))).toEqual(everything);
  });

  it('downloads the list of files again when that is damaged, instead of believing it', async () => {
    const { device, manifestOfZoo } = await deviceWithZoo();
    const { bytes } = (await device.storage.blobs.get(manifestOfZoo))!;
    const damaged = stableBytes({ ...JSON.parse(new TextDecoder().decode(bytes)), resources: [], files: [] });
    await device.storage.blobs.put(manifestOfZoo, { bytes: damaged, mime: 'application/json' });
    const app = await device.open({ storage: loseDocument(device.storage, 'packs', 'zoo') });
    expect(app.getState()).toMatchObject({ installed: [{ id: CORE_PACK_ID }], job: { packIds: ['zoo'], status: 'paused' } });
    expect(await app.resume()).toBe(true);
    expect(server.requests).toEqual([contentPaths.file(manifestOfZoo)]);
    expect(await visiblePictures(app)).toEqual(everything);
  });

  it('forgets a lost pack when nobody wants to download it again', async () => {
    const { device, manifestOfZoo } = await deviceWithZoo();
    await device.storage.blobs.delete([manifestOfZoo]);
    const storage = loseDocument(device.storage, 'packs', 'zoo');
    await (await device.open({ storage })).cancel();
    expect((await device.open({ storage })).getState()).toMatchObject({ job: null, installed: [{ id: CORE_PACK_ID }] });
    // What was damaged is gone, so everything else works like before.
    const app = await device.open();
    await app.cleanUp();
    expect(await storedPictures(device.storage)).toEqual(['pig']);
    expect((await app.check())!.available).toMatchObject([{ summary: { id: 'zoo' } }]);
  });

  it('gives nothing up because of one bad moment', async () => {
    const { device } = await deviceWithZoo();
    let isBad = true;
    const storage = guardStorage(device.storage, (call) => {
      if (isBad && /^(packs|previousPacks|blobs)\./.test(call)) throw new Error('The connection was lost');
    });
    const app = await device.open({ storage });
    expect(app.getState()).toMatchObject({ installed: [{ source: 'starter' }], job: null, error: { code: 'unexpected', message: 'The connection was lost' } });
    isBad = false;
    // Not even the means to make a document again, which turns out to be needed right away.
    expect(await visiblePictures(await device.open({ storage: loseDocument(device.storage, 'packs', 'zoo'), client: null }))).toEqual(everything);
    expect(await visiblePictures(await device.open())).toEqual(everything);
  });

  it('remembers what a newer app has installed when that app returns', async () => {
    const starter = starterOf(await server.publish([await core(['cow'])]));
    await server.publish([await core(['cow', 'robot'], { requires: { app: '2.0.0' } })]);
    const device = createDevice(server, { starter });
    await (await device.open({ appVersion: '2.0.0' })).install([CORE_PACK_ID]);
    await device.open({ appVersion: '1.9.0' });
    await device.open({ appVersion: '2.0.0' });
    const storage = loseDocument(device.storage, 'packs', CORE_PACK_ID);
    expect(await visiblePictures(await device.open({ appVersion: '2.0.0', storage }))).toEqual({ [CORE_PACK_ID]: ['cow', 'robot'] });
  });
});
