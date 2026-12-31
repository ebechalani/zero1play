import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CORE_PACK_ID, zAttempt } from '../schema/index.ts';
import {
  activity,
  bytesOf,
  core,
  createDevice,
  createTestServer,
  guardStorage,
  lesson,
  NOW,
  pack,
  picture,
  picturesIn,
  resource,
  starterOf,
  storedPictures,
  visiblePictures,
  type TestDevice,
  type TestServer,
} from './test-kit.ts';
import type { ContentManager } from './types.ts';

let server: TestServer;
let device: TestDevice;
let app: ContentManager;

/** A cow and a hen in the app. A farm (cow, pig) and a zoo (pig, lion) are installed. */
beforeEach(async () => {
  server = await createTestServer();
  device = createDevice(server, { starter: starterOf(await server.publish([await core(['cow', 'hen'])])) });
  await server.publish([await core(['cow', 'hen']), await pack('farm', ['cow', 'pig']), await pack('zoo', ['pig', 'lion', 'owl'])]);
  app = await device.open();
  await app.install(['farm', 'zoo']);
  app = await device.open();
});

/** Stores files the way the workshop does, before a document mentions them. */
async function store(...names: string[]) {
  const files = await Promise.all(names.map((name) => picture(name)));
  for (const file of files) await device.storage.blobs.put(file.hash, { bytes: bytesOf(file), mime: file.mime });
  return files;
}
const saveActivity = async (id: string, pictures: string[], changes = {}) => {
  const snapshots = await Promise.all(pictures.map(async (name) => resource(name, { image: await picture(name) })));
  await device.storage.docs('activities').put(activity(id, pictures, { origin: 'teacher', snapshots, ...changes }));
};

describe('removing a pack', () => {
  it('deletes the files that nobody else uses', async () => {
    expect(await storedPictures(device.storage)).toEqual(['lion', 'owl', 'pig']);
    await app.remove('zoo');
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'], farm: ['cow', 'pig'] });
    expect(await storedPictures(device.storage)).toEqual(['pig']);
    expect(await device.storage.blobs.list()).toHaveLength(2);
    await app.check();
    expect(app.getState().offer).toMatchObject({ updates: [], available: [{ summary: { id: 'zoo' }, downloadBytes: 200 }] });
    expect(Object.keys(await visiblePictures(await device.open()))).toEqual([CORE_PACK_ID, 'farm']);
  });

  it('leaves the activities of a teacher complete', async () => {
    const [voice, thumbnail] = await store('voice', 'thumbnail');
    await saveActivity('mine', ['lion'], { voice: { ar: voice }, thumbnail });
    await app.remove('zoo');
    await app.cleanUp();
    expect(await storedPictures(device.storage)).toEqual(['lion', 'pig', 'thumbnail', 'voice']);
  });

  it('leaves files alone that have nothing to do with it, such as a recording that is not saved yet', async () => {
    await store('recording');
    await app.remove('zoo');
    expect(await storedPictures(device.storage)).toEqual(['pig', 'recording']);
  });

  it('is not possible for the core pack', async () => {
    await expect(app.remove(CORE_PACK_ID)).rejects.toThrow('A pack that is part of the app cannot be removed');
    expect(app.getState().installed).toHaveLength(3);
  });

  it('is harmless when the pack is not there', async () => {
    await app.remove('atlantis');
    expect(app.getState().installed).toHaveLength(3);
  });

  it('forgets its previous version as well', async () => {
    await server.publish([await pack('farm', ['pig']), await pack('zoo', ['panda'])]);
    await app.check();
    await app.install(['zoo']);
    expect(await storedPictures(device.storage)).toEqual(['lion', 'owl', 'panda', 'pig']);
    await app.remove('zoo');
    expect(app.getState().canRollback).toBe(false);
    expect(await storedPictures(device.storage)).toEqual(['pig']);
  });

  it('also stops its download, but not that of others', async () => {
    await server.publish([await pack('farm', ['pig', 'duck']), await pack('zoo', ['pig', 'panda']), await pack('space', ['moon'])]);
    await app.check();
    server.trouble = (path) => (picturesIn([path]).length > 0 ? new Promise(() => {}) : undefined);
    const zoo = app.install(['zoo']);
    const others = app.install(['farm', 'space']);
    await vi.waitFor(() => expect(picturesIn(server.requests)).toContain('panda'));
    await app.remove('zoo');
    expect(await zoo).toBe(false);
    await vi.waitFor(() => expect(picturesIn(server.requests)).toContain('moon'));
    await app.remove('space');
    await app.pause();
    server.trouble = null;
    expect(await others).toBe(false);
    expect(app.getState().job).toMatchObject({ packIds: ['farm'], status: 'paused' });
    await app.resume();
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'], farm: ['duck', 'pig'] });
    expect((await device.open()).getState().job).toBeNull();
  });
});

describe('saved work that depends on a pack', () => {
  it('is found through its pictures, its scene and its configuration', async () => {
    await saveActivity('with-lion', ['lion', 'cow']);
    await saveActivity('with-pig', ['pig']);
    await saveActivity('own-picture', ['my-cat']);
    await saveActivity('in-the-zoo', [], { scene: { backgroundId: 'owl', characterId: null, themeId: null, music: null } });
    await device.storage.docs('activities').put(activity('by-name', [], { config: { rounds: [{ answer: { resourceId: 'lion' } }] } }));
    const lessons = [lesson('l1', ['with-lion']), lesson('l2', ['with-pig', 'zoo-game']), lesson('l3', ['farm-game', 'with-pig'])];
    await device.storage.docs('sequences').putMany(lessons);
    const { activities, sequences } = await app.dependents('zoo');
    // The pig is also on the farm.
    expect(activities.map(({ id }) => id)).toEqual(['by-name', 'in-the-zoo', 'with-lion']);
    expect(sequences.map(({ id }) => id)).toEqual(['l1', 'l2']);
    expect(await app.dependents('farm')).toMatchObject({ activities: [], sequences: [{ id: 'l3' }] });
    await app.remove('farm');
    expect((await app.dependents('zoo')).activities.map(({ id }) => id)).toContain('with-pig');
    expect(await app.dependents('atlantis')).toEqual({ activities: [], sequences: [] });
  });
});

describe('cleaning up', () => {
  it('never touches anything that is in use', async () => {
    const stores = {
      profiles: 0, attempts: 0, sessions: 0, activities: 1, revisions: 1, sequences: 1, missions: 1, packs: 0, previousPacks: 0, notes: 1, collections: 1, pictures: 1,
    };
    for (const [name, isPossible] of Object.entries(stores)) {
      if (!isPossible) continue;
      const [cover] = await store(`file-in-${name}`);
      await device.storage.docs(name as 'activities').put({ id: 'x', deep: [{ cover }] } as never);
    }
    const [draft] = await store('unsaved');
    await store('garbage');
    app = await device.open({ protectedFiles: async () => [draft.hash] });
    const before = await storedPictures(device.storage);
    expect(await app.cleanUp()).toEqual({ files: 1, bytes: 100 });
    expect(await storedPictures(device.storage)).toEqual(before.filter((name) => name !== 'garbage'));
    expect(await app.cleanUp()).toEqual({ files: 0, bytes: 0 });
    expect((await visiblePictures(app)).zoo).toEqual(['lion', 'owl', 'pig']);
  });

  it('deletes nothing as long as the app is open in another window, which may need any of it', async () => {
    let isShared = true;
    app = await device.open({ isShared: async () => isShared });
    await store('recording');
    await app.remove('zoo');
    expect(app.getState().installed.map(({ id }) => id)).toEqual([CORE_PACK_ID, 'farm']);
    expect(await app.cleanUp()).toEqual({ files: 0, bytes: 0, isShared: true });
    expect(await storedPictures(device.storage)).toEqual(['lion', 'owl', 'pig', 'recording']);
    isShared = false;
    // Three pictures and the manifest of the zoo.
    expect(await app.cleanUp()).toMatchObject({ files: 4 });
    expect(await storedPictures(device.storage)).toEqual(['pig']);
  });

  it('forgets the files that are named, unless somebody needs them, and nothing else', async () => {
    let isShared = false;
    const [mine, everybodys, held, rest] = await store('mine', 'everybodys', 'held', 'rest');
    app = await device.open({ protectedFiles: async () => [held.hash], isShared: async () => isShared });
    await device.storage.docs('pictures').put({ id: 'p', profileId: 'sami', hash: everybodys.hash } as never);
    const kept = (await storedPictures(device.storage)).filter((name) => name !== 'mine');
    await app.forget([mine, everybodys, held].map(({ hash }) => hash));
    expect(await storedPictures(device.storage)).toEqual(kept);
    expect(kept).toEqual(expect.arrayContaining(['everybodys', 'held', 'rest']));
    isShared = true;
    await app.forget([rest.hash]);
    expect(await storedPictures(device.storage)).toEqual(kept);
  });

  it('keeps a stored file that somebody begins to use in the meantime', async () => {
    const [recording] = await store('recording');
    const inUse = new Set<string>();
    const storage = guardStorage(device.storage, (call) => {
      if (call === 'activities.getAll') inUse.add(recording.hash);
    });
    app = await device.open({ storage, protectedFiles: () => inUse });
    expect(await app.cleanUp()).toEqual({ files: 0, bytes: 0 });
    expect(await storedPictures(device.storage)).toContain('recording');
  });

  it('keeps the files of a pack whose document got lost since the start', async () => {
    await device.storage.docs('packs').delete('zoo');
    expect(await app.cleanUp()).toEqual({ files: 0, bytes: 0 });
    expect((await visiblePictures(await device.open({ client: null }))).zoo).toEqual(['lion', 'owl', 'pig']);
  });

  it('keeps the way back, and lets go of what is older', async () => {
    for (const name of ['panda', 'tiger']) {
      await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig']), await pack('zoo', [name])]);
      app = await device.open();
      await app.install(['zoo']);
    }
    app = await device.open();
    await app.cleanUp();
    expect(await storedPictures(device.storage)).toEqual(['panda', 'pig', 'tiger']);
    await app.rollback();
    expect((await visiblePictures(app)).zoo).toEqual(['panda']);
  });

  it('keeps what a teacher used, after an update has dropped it', async () => {
    await saveActivity('mine', ['lion', 'owl']);
    for (const name of ['panda', 'tiger']) {
      await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig']), await pack('zoo', [name])]);
      app = await device.open();
      await app.install(['zoo', 'farm']);
    }
    app = await device.open();
    await app.cleanUp();
    expect(await storedPictures(device.storage)).toEqual(['lion', 'owl', 'panda', 'pig', 'tiger']);
  });

  it('keeps what a paused download has collected, also after a restart', async () => {
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig']), await pack('zoo', ['a', 'b', 'c', 'd', 'e', 'f'])]);
    await app.check();
    server.trouble = (path) => (['e', 'f'].includes(picturesIn([path])[0]) ? new Promise(() => {}) : undefined);
    void app.install(['zoo']);
    await vi.waitFor(async () => expect(await storedPictures(device.storage)).toHaveLength(7));
    // Never in the middle of a download.
    await store('garbage');
    expect(await app.cleanUp()).toEqual({ files: 0, bytes: 0 });
    app = await device.open();
    expect(await app.cleanUp()).toEqual({ files: 1, bytes: 100 });
    expect(await storedPictures(device.storage)).toEqual(['a', 'b', 'c', 'd', 'lion', 'owl', 'pig']);
  });

  it('deletes nothing when it cannot find out what is needed', async () => {
    await store('garbage');
    const storage = guardStorage(device.storage, (call) => {
      if (call === 'revisions.getAll') throw new Error('The database is locked');
    });
    app = await device.open({ storage });
    await expect(app.cleanUp()).rejects.toMatchObject({ code: 'unexpected' });
    expect(await storedPictures(device.storage)).toContain('garbage');
  });

  it('does not read the results of games, because there are so many and none has a file', async () => {
    const calls: string[] = [];
    app = await device.open({ storage: guardStorage(device.storage, (call) => void calls.push(call)) });
    await app.cleanUp();
    await app.storageReport();
    expect(calls.filter((call) => call.startsWith('attempts'))).toEqual([]);
    const file = await picture('photo');
    const attempt = {
      id: 'a', profileId: 'maya', activityId: 'x', activityVersion: 1, engineId: 'memory', worldId: null, skills: [], difficulty: 1, startedAt: NOW,
      finishedAt: NOW, durationMs: 1, completed: true, rounds: 1, firstTry: 1, questions: 1, mistakes: 0, hints: 0, accuracy: 1, stars: 3, missed: [],
    };
    expect(zAttempt.parse({ ...attempt, photo: file })).not.toHaveProperty('photo');
  });
});

describe('the storage report', () => {
  it('tells who needs how much', async () => {
    const [voice] = await store('voice', 'garbage');
    await saveActivity('mine', ['owl'], { voice: { en: voice } });
    const manifestBytes = Object.fromEntries(app.getState().installed.map(({ id, summary }) => [id, summary.manifest.bytes]));
    const [painting] = await store('painting');
    await device.storage.docs('pictures').put({ id: 'p', profileId: 'maya', hash: painting.hash } as never);
    const report = await app.storageReport();
    expect(report).toEqual({
      packs: [{ id: CORE_PACK_ID, bytes: 0 }, { id: 'farm', bytes: manifestBytes.farm }, { id: 'zoo', bytes: manifestBytes.zoo + 100 }],
      shared: 100,
      activities: 200,
      pictures: 100,
      other: 100,
      total: manifestBytes.farm + manifestBytes.zoo + 600,
    });
  });

  it('counts the previous version of a pack as part of it', async () => {
    const before = (await app.storageReport()).packs[2].bytes;
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig']), await pack('zoo', ['pig', 'panda'])]);
    await app.check();
    await app.install(['zoo']);
    const after = (await app.storageReport()).packs[2].bytes;
    expect(after - before).toBe(100 + app.getState().installed[2].summary.manifest.bytes);
  });
});
