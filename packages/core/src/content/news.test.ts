import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contentPaths, CORE_PACK_ID, type Channel } from '../schema/index.ts';
import { StorageFullError } from '../storage/errors.ts';
import { createSigningKey, sha256 } from '../util/hash.ts';
import { buildRelease, signRelease } from './builder.ts';
import { stableBytes } from './stable-json.ts';
import {
  activity,
  core,
  createDevice,
  createTestServer,
  guardStorage,
  NOW,
  pack,
  picture,
  picturesIn,
  starterOf,
  visiblePictures,
  type TestDevice,
  type TestServer,
} from './test-kit.ts';
import type { ContentOffer } from './types.ts';

let server: TestServer;
let device: TestDevice;
beforeEach(async () => {
  server = await createTestServer();
  device = createDevice(server, { starter: starterOf(await server.publish([await core(['cow', 'hen'])])) });
});

/** The packs of an offer with the size of their download. */
function sizes(offer: ContentOffer | null) {
  const of = (list: ContentOffer['updates']) => Object.fromEntries(list.map(({ summary, downloadBytes }) => [summary.id, downloadBytes]));
  return offer && { updates: of(offer.updates), available: of(offer.available), rolledBack: of(offer.rolledBack) };
}
const nothing = { updates: {}, available: {}, rolledBack: {} };

describe('looking for news', () => {
  it('finds nothing when everything is up to date', async () => {
    const app = await device.open();
    const offer = await app.check();
    expect(sizes(offer)).toEqual(nothing);
    expect(app.getState()).toMatchObject({ offer, error: null });
    expect(app.getState().lastCheckedAt).not.toBeNull();
    // Remembered for the next start, which may be offline.
    expect((await device.open()).getState().lastCheckedAt).toBe(app.getState().lastCheckedAt);
  });

  it('offers updates and new packs, and only counts what this device lacks', async () => {
    await server.publish([
      await core(['cow', 'hen', 'pig'], { resources: [...(await core(['cow', 'hen'])).resources, ...(await core(['pig'])).resources] }),
      await pack('farm', ['cow', 'pig'], { cover: await picture('barn', 2000) }),
      await pack('space', ['moon', 'sun']),
    ]);
    const app = await device.open();
    const offer = await app.check();
    expect(offer).toMatchObject({ release: 2, title: { en: 'News' }, updates: [{ compatible: true }] });
    expect(sizes(offer)).toEqual({ updates: { [CORE_PACK_ID]: 100 }, available: { farm: 2100, space: 200 }, rolledBack: {} });
    // Files of one pack do not have to be downloaded for the next one.
    await app.install(['farm']);
    expect(sizes(app.getState().offer)).toEqual({ updates: { [CORE_PACK_ID]: 0 }, available: { space: 200 }, rolledBack: {} });
  });

  it('is not an error to be offline', async () => {
    const app = await device.open();
    await server.publish([await core(['cow', 'pig'])]);
    const offer = await app.check();
    server.trouble = () => Promise.reject(new TypeError('Failed to fetch'));
    const before = app.getState();
    expect(await app.check()).toBeNull();
    expect(app.getState()).toBe(before);
    expect(app.getState().offer).toBe(offer);
  });

  it('is shown on a full device as well, where not even the date can be saved', async () => {
    await server.publish([await core(['cow', 'pig'])]);
    const storage = guardStorage(device.storage, (call) => {
      if (call === 'atomic') throw new StorageFullError();
    });
    const app = await device.open({ storage });
    expect(sizes(await app.check())).toEqual({ ...nothing, updates: { [CORE_PACK_ID]: 100 } });
    expect(app.getState()).toMatchObject({ error: null, offer: { release: 2 } });
  });

  it('is not an error to have no server', async () => {
    expect(await (await device.open({ client: null })).check()).toBeNull();
  });

  it('asks once when two screens want to know at the same time', async () => {
    const app = await device.open();
    server.requests = [];
    const [one, two] = await Promise.all([app.check(), app.check()]);
    expect(one).toBe(two);
    expect(server.requests.filter((path) => path.startsWith('channels/'))).toHaveLength(1);
    await app.check();
    expect(server.requests.filter((path) => path.startsWith('channels/'))).toHaveLength(2);
  });

  it('can look at a preview instead', async () => {
    await server.publish([await core(['cow', 'secret'])], { channel: 'preview-1' });
    expect(sizes(await (await device.open()).check())).toEqual(nothing);
    const preview = await device.open({ channel: 'preview-1' });
    await preview.check();
    await preview.install([CORE_PACK_ID]);
    expect(await visiblePictures(preview)).toEqual({ [CORE_PACK_ID]: ['cow', 'secret'] });
  });

  it('shows seasonal packs in their season only', async () => {
    const seasons = { ramadan: ['02-10', '03-20'], winter: ['12-01', '01-31'], always: null } as const;
    const packs = await Promise.all(
      Object.entries(seasons).map(async ([id, dates]) => pack(id, [id], { season: dates && { from: dates[0], to: dates[1] } })),
    );
    await server.publish(packs);
    const on = async (date: string) => Object.keys(sizes(await (await device.open({ now: () => `${date}T12:00:00.000Z` })).check())!.available);
    expect(await on('2026-02-10')).toEqual(['ramadan', 'always']);
    expect(await on('2026-03-21')).toEqual(['always']);
    expect(await on('2026-12-24')).toEqual(['winter', 'always']);
    expect(await on('2027-01-31')).toEqual(['winter', 'always']);
    // Whoever has a pack keeps it, and gets its updates.
    const app = await device.open({ now: () => '2026-02-20T12:00:00.000Z' });
    await app.install(['ramadan']);
    await server.publish([await pack('ramadan', ['lantern'])]);
    const offer = await (await device.open({ now: () => '2026-07-01T12:00:00.000Z' })).check();
    expect(sizes(offer)).toEqual({ ...nothing, updates: { ramadan: 100 } });
  });

  it('offers a pack again that has lost files, and brings them back', async () => {
    await server.publish([await core(['cow', 'hen']), await pack('space', ['moon', 'sun'])]);
    const app = await device.open();
    await app.install(['space']);
    const { installed } = app.getState();
    await device.storage.blobs.delete([(await picture('sun')).hash]);
    expect(sizes(await app.check())).toEqual({ ...nothing, updates: { space: 100 } });
    server.requests = [];
    expect(await app.install(['space'])).toBe(true);
    expect(picturesIn(server.requests)).toEqual(['sun']);
    expect(await visiblePictures(app)).toMatchObject({ space: ['moon', 'sun'] });
    expect(app.getState()).toMatchObject({ canRollback: false, offer: { updates: [] } });
    expect(app.getState().installed).toBe(installed);
  });
});

describe('packs this app is too old for', () => {
  it('are shown with the reason, and their manifest is not even fetched', async () => {
    const engine = { id: 'memory', version: '1.1.0' };
    await server.publish([
      await core(['cow', 'pig'], { requires: { app: '1.1.0' } }),
      await pack('farm', ['pig'], { activities: [activity('a', [], { engine })] }),
      await pack('robots', ['robot'], { activities: [activity('b', [], { engine: { id: 'hologram', version: '1.0.0' } })] }),
    ]);
    const app = await device.open();
    server.requests = [];
    const offer = await app.check();
    expect(offer).toMatchObject({
      updates: [{ summary: { id: CORE_PACK_ID }, compatible: false, reason: 'app', downloadBytes: 200 }],
      available: [
        { summary: { id: 'farm' }, compatible: false, reason: 'engine' },
        { summary: { id: 'robots' }, compatible: false, reason: 'engine' },
      ],
    });
    expect(server.requests).toHaveLength(2);
  });

  it('include those whose manifest it cannot read', async () => {
    const built = await buildRelease({ packs: [await core(['cow', 'hen']), await pack('odd', ['x'])], previous: null, title: {}, notes: {}, now: NOW });
    const bytes = stableBytes({ ...built.manifests[1], resources: [{ kind: 'hologram' }] });
    const file = { hash: await sha256(bytes), bytes, mime: 'application/json' } as const;
    const [first, odd] = built.release.packs;
    const packs = [first, { ...odd, manifest: { hash: file.hash, bytes: bytes.byteLength } }];
    await server.release({ ...built, release: { ...built.release, packs }, files: [...built.files, file] });
    const app = await device.open();
    expect(await app.check()).toMatchObject({ available: [{ summary: { id: 'odd' }, compatible: false, reason: 'app' }] });
    await expect(app.install(['odd'])).rejects.toMatchObject({ code: 'incompatible' });
  });
});

describe('content that cannot be trusted', () => {
  const readChannel = () => JSON.parse(new TextDecoder().decode(server.files.get('channels/stable.json'))) as Channel;
  const writeChannel = (channel: Channel) => server.files.set('channels/stable.json', stableBytes(channel));

  /** Checks, and expects that the app refuses and goes on with what it has. */
  async function expectRefusal(code: string) {
    const app = await device.open();
    await expect(app.check()).rejects.toMatchObject({ name: 'ContentError', code });
    expect(app.getState()).toMatchObject({ error: { code }, offer: null, lastCheckedAt: null });
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ code });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
    expect(await device.storage.blobs.list()).toEqual([]);
  }

  it('is a channel without a signature', async () => {
    await server.publish([await core(['cow/evil'])]);
    writeChannel({ ...readChannel(), signature: null });
    await expectRefusal('untrusted');
  });

  it('is a release signed with the wrong key, even under the name of the right one', async () => {
    const stranger = await createSigningKey();
    const [keyId] = Object.keys(server.trustedKeys);
    const built = await buildRelease({ packs: [await core(['cow/evil'])], previous: null, title: {}, notes: {}, now: NOW });
    for (const name of [stranger.keyId, keyId]) {
      const { channel, files } = await signRelease({ ...built, release: { ...built.release, release: 9 } }, stranger.privateKey, name);
      for (const file of files) server.files.set(contentPaths.file(file.hash), file.bytes);
      writeChannel(channel);
      await expectRefusal('untrusted');
    }
  });

  it('is a signature that belongs to another release', async () => {
    const old = readChannel();
    await server.publish([await core(['cow/evil'])]);
    writeChannel({ ...readChannel(), signature: old.signature });
    await expectRefusal('untrusted');
    writeChannel({ ...old, release: 99 });
    await expectRefusal('untrusted');
  });

  it('is a release manifest that was changed', async () => {
    const { release } = await server.publish([await core(['cow/evil'])]);
    const path = contentPaths.file(readChannel().manifest.hash);
    server.files.set(path, stableBytes({ ...release, packs: [] }));
    await expectRefusal('damaged');
  });

  it('is a pack manifest that was changed', async () => {
    const { release, manifests } = await server.publish([await core(['cow', 'pig'])]);
    server.files.set(contentPaths.file(release.packs[0].manifest.hash), stableBytes({ ...manifests[0], activities: [] }));
    const app = await device.open();
    // The release is fine, so the update is offered. Its real size is not known.
    expect(await app.check()).toMatchObject({ updates: [{ downloadBytes: 200 }] });
    await expect(app.install([CORE_PACK_ID])).rejects.toMatchObject({ code: 'damaged' });
    expect(app.getState()).toMatchObject({ error: { code: 'damaged' }, job: { status: 'paused' } });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });

  it('is not an old release, but that changes nothing', async () => {
    const old = readChannel();
    await server.publish([await core(['cow', 'pig'])]);
    const app = await device.open();
    await app.install([CORE_PACK_ID]);
    writeChannel(old);
    // First from a cache in the same session, then after a restart.
    expect(sizes(await app.check())).toEqual(nothing);
    expect(app.getState().offer?.release).toBe(2);
    const next = await device.open();
    expect(sizes(await next.check())).toEqual(nothing);
    expect(await next.install([CORE_PACK_ID])).toBe(true);
    expect(await visiblePictures(next)).toEqual({ [CORE_PACK_ID]: ['cow', 'pig'] });
  });
});

describe('packs that come and go', () => {
  it('stay on the device when they are withdrawn, and are updated when they come back', async () => {
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig'])]);
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig', 'goat'])]);
    const app = await device.open();
    await app.install(['farm']);
    await server.publish([await core(['cow', 'hen'])]);
    expect(sizes(await app.check())).toEqual(nothing);
    expect(await app.install(['farm'])).toBe(true);
    expect(await visiblePictures(app)).toMatchObject({ farm: ['goat', 'pig'] });
    // The builder does not know the pack any more and starts again with version 1.
    const { release } = await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig', 'duck'])]);
    expect(release.packs[1].version).toBe(1);
    expect(sizes(await app.check())).toEqual({ ...nothing, updates: { farm: 100 } });
    await app.install(['farm']);
    expect(await visiblePictures(app)).toMatchObject({ farm: ['duck', 'pig'] });
  });

  it('are updated even if a server was restored from a backup and gives the same numbers to other content', async () => {
    const backup = await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig'])]);
    await server.publish([await core(['cow', 'hen']), await pack('farm', ['pig', 'goat'])]);
    const app = await device.open();
    await app.install(['farm']);
    const packs = [await core(['cow', 'hen']), await pack('farm', ['pig', 'duck'])];
    const { release } = await server.release(await buildRelease({ packs, previous: backup, title: { en: 'News' }, notes: {}, now: NOW }));
    expect(app.getState().installed[1]).toMatchObject({ release: release.release, summary: { version: release.packs[1].version } });
    expect(sizes(await app.check())).toEqual({ ...nothing, updates: { farm: 100 } });
    await app.install(['farm']);
    expect(await visiblePictures(app)).toMatchObject({ farm: ['duck', 'pig'] });
    expect(sizes(await app.check())).toEqual(nothing);
  });
});

describe('listening', () => {
  it('goes on when a screen has a problem', async () => {
    const app = await device.open();
    const errors: unknown[] = [];
    const queue = vi.spyOn(globalThis, 'queueMicrotask').mockImplementation((work) => {
      try {
        work();
      } catch (error) {
        errors.push(error);
      }
    });
    const after = vi.fn();
    app.subscribe(() => {
      throw new Error('broken screen');
    });
    app.subscribe(after);
    await server.publish([await core(['cow', 'pig'])]);
    await app.check();
    expect(await app.install([CORE_PACK_ID])).toBe(true);
    queue.mockRestore();
    expect(after).toHaveBeenCalled();
    expect(errors[0]).toMatchObject({ message: 'broken screen' });
  });
});
