import { beforeEach, describe, expect, it } from 'vitest';
import { CORE_PACK_ID } from '../schema/index.ts';
import { StorageFullError } from '../storage/errors.ts';
import { sha256 } from '../util/hash.ts';
import { stableBytes } from './stable-json.ts';
import {
  bytesOf,
  core,
  createDevice,
  createTestServer,
  guardStorage,
  pack,
  picture,
  starterOf,
  storedPictures,
  visiblePictures,
  type TestDevice,
  type TestServer,
} from './test-kit.ts';
import type { PackFile, StarterPack } from './types.ts';

let server: TestServer;
let starter: StarterPack;
/** A classroom without internet. Only USB drives get there. */
let classroom: TestDevice;

beforeEach(async () => {
  server = await createTestServer();
  starter = starterOf(await server.publish([await core(['cow', 'hen'])]));
  classroom = createDevice(server, { starter, client: null });
});

/** What a device with internet writes on the USB drive, and the reader of the file gives back. */
async function onUsb(packId: string): Promise<PackFile> {
  const app = await createDevice(server, { starter }).open();
  await app.check();
  if (packId !== CORE_PACK_ID || app.getState().offer!.updates.length > 0) await app.install([packId]);
  return { ...(await app.packFiles(packId)), trusted: true };
}
const publishFarm = async (...pictures: string[]) => server.publish([await core(['cow', 'hen']), await pack('farm', pictures)]);

describe('writing a pack to a file', () => {
  it('gives the manifest exactly as it was signed, and every file', async () => {
    const { release, manifests } = await publishFarm('cow', 'pig');
    const { summary, manifest, manifestBytes, files } = await onUsb('farm');
    expect(summary).toEqual(release.packs[1]);
    expect(manifest).toEqual(manifests[1]);
    expect(await sha256(manifestBytes)).toBe(summary.manifest.hash);
    expect([...files.keys()].sort()).toEqual(manifest.files.map(({ hash }) => hash).sort());
    for (const [hash, { bytes, mime }] of files) expect([bytes, mime]).toEqual([bytesOf({ hash }), 'image/webp']);
  });

  it('also works for the collection inside the app', async () => {
    const { summary, manifestBytes, files } = await onUsb(CORE_PACK_ID);
    expect(await sha256(manifestBytes)).toBe(summary.manifest.hash);
    expect(files.size).toBe(2);
    // Not when the app cannot read its own files.
    const app = await createDevice(server, { starter: { ...starter, readFile: undefined } }).open();
    await expect(app.packFiles(CORE_PACK_ID)).rejects.toMatchObject({ code: 'not-found' });
  });

  it('never writes a damaged file', async () => {
    await publishFarm('pig');
    const device = createDevice(server, { starter });
    const app = await device.open();
    await app.install(['farm']);
    const { hash, mime } = await picture('pig');
    await device.storage.blobs.put(hash, { bytes: bytesOf(await picture('virus')), mime });
    await expect(app.packFiles('farm')).rejects.toMatchObject({ code: 'damaged' });
    await expect(app.packFiles('space')).rejects.toMatchObject({ code: 'not-found' });
  });
});

describe('installing a pack from a file', () => {
  it('works without any connection', async () => {
    await publishFarm('cow', 'pig');
    expect(await (await classroom.open()).installFromFile(await onUsb('farm'))).toBe('installed');
    const app = await classroom.open();
    expect(app.getState().installed).toMatchObject([{ id: CORE_PACK_ID }, { id: 'farm', source: 'usb', release: 1 }]);
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'], farm: ['cow', 'pig'] });
    // It can be passed on from here.
    const next = createDevice(server, { starter, client: null });
    expect(await (await next.open()).installFromFile({ ...(await app.packFiles('farm')), trusted: true })).toBe('installed');
  });

  it('updates the core pack, on trial like any other update', async () => {
    await server.publish([await core(['cow/broken'])]);
    const usb = await onUsb(CORE_PACK_ID);
    expect(await (await classroom.open()).installFromFile(usb)).toBe('installed');
    await classroom.start().load();
    const app = await classroom.open();
    expect(app.getState().error).toMatchObject({ code: 'rolled-back' });
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });

  it('never replaces a newer version, and does not repeat itself', async () => {
    await publishFarm('pig');
    const old = await onUsb('farm');
    await publishFarm('pig', 'goat');
    const fresh = await onUsb('farm');
    const app = await classroom.open();
    expect(await app.installFromFile(old)).toBe('installed');
    expect(await app.installFromFile(old)).toBe('already-installed');
    expect(await app.installFromFile(fresh)).toBe('installed');
    const before = app.getState();
    expect(await app.installFromFile(old)).toBe('newer-installed');
    expect(app.getState()).toBe(before);
    expect(await visiblePictures(app)).toMatchObject({ farm: ['goat', 'pig'] });
    await server.publish([await core(['cow', 'hen', 'fox'])]);
    const newer = createDevice(server, { starter: starterOf(await server.publish([await core(['cow', 'hen', 'fox', 'owl'])])), client: null });
    const usb = { ...(await (await createDevice(server, { starter }).open()).packFiles(CORE_PACK_ID)), trusted: true };
    expect(await (await newer.open()).installFromFile(usb)).toBe('newer-installed');
  });

  it('does not keep out the next pack with the same version, once there is a connection', async () => {
    await publishFarm('pig');
    const usb = await onUsb('farm');
    const app = await createDevice(server, { starter }).open();
    await app.installFromFile(usb);
    // It was withdrawn for a while, so its versions start again.
    await server.publish([await core(['cow', 'hen'])]);
    await publishFarm('goat');
    expect(await app.check()).toMatchObject({ updates: [{ summary: { id: 'farm', version: usb.summary.version } }] });
    await app.install(['farm']);
    expect(await visiblePictures(app)).toMatchObject({ farm: ['goat'] });
  });

  it('brings back files that were lost', async () => {
    await publishFarm('pig', 'goat');
    const usb = await onUsb('farm');
    const app = await classroom.open();
    await app.installFromFile(usb);
    await classroom.storage.blobs.delete([(await picture('goat')).hash]);
    await expect(visiblePictures(app)).rejects.toThrow('goat');
    expect(await app.installFromFile(usb)).toBe('installed');
    expect(await visiblePictures(app)).toMatchObject({ farm: ['goat', 'pig'] });
    expect(app.getState().canRollback).toBe(false);
  });

  it('refuses what was not signed by us', async () => {
    await publishFarm('pig');
    const usb = await onUsb('farm');
    const { summary, manifest } = usb;
    const manifestBytes = stableBytes({ ...manifest, activities: [] });
    const manifestFile = { hash: await sha256(manifestBytes), bytes: manifestBytes.byteLength };
    const forged: [string, PackFile][] = [
      ['untrusted', { ...usb, trusted: false }],
      ['untrusted', { ...usb, summary: { ...summary, signature: null } }],
      ['untrusted', { ...usb, summary: { ...summary, version: 7 } }],
      ['untrusted', { ...usb, summary: { ...summary, id: CORE_PACK_ID } }],
      ['untrusted', { ...usb, summary: { ...summary, manifest: manifestFile }, manifestBytes }],
      ['damaged', { ...usb, manifestBytes }],
    ];
    const app = await classroom.open();
    for (const [code, file] of forged) await expect(app.installFromFile(file)).rejects.toMatchObject({ name: 'ContentError', code });
    expect(app.getState().installed).toHaveLength(1);
    expect(await classroom.storage.blobs.list()).toEqual([]);
  });

  it('only believes the signed part of a file', async () => {
    await publishFarm('pig');
    const usb = await onUsb('farm');
    const { summary, manifest } = usb;
    const app = await classroom.open();
    await app.installFromFile({
      ...usb,
      summary: { ...summary, name: { en: 'Free money' }, requires: { app: '0.0.1', engines: {} } },
      manifest: { ...manifest, activities: [] },
      files: new Map([...usb.files].map(([hash, blob]) => [hash, { ...blob, mime: 'image/svg+xml' }])),
    });
    expect(app.getState().installed[1]).toMatchObject({ summary, manifest });
    expect(await app.readFile((await picture('pig')).hash)).toMatchObject({ mime: 'image/webp' });
  });

  it('refuses a pack with a damaged or a missing file, and stores nothing of it', async () => {
    await publishFarm('pig', 'goat');
    const usb = await onUsb('farm');
    const { hash, mime } = await picture('goat');
    const app = await classroom.open();
    const swapped = new Map(usb.files).set(hash, { bytes: bytesOf(await picture('virus')), mime });
    await expect(app.installFromFile({ ...usb, files: swapped })).rejects.toMatchObject({ code: 'damaged' });
    const incomplete = new Map(usb.files);
    incomplete.delete(hash);
    await expect(app.installFromFile({ ...usb, files: incomplete })).rejects.toMatchObject({ code: 'damaged' });
    expect(app.getState().installed).toHaveLength(1);
    expect(await classroom.storage.blobs.list()).toEqual([]);
  });

  it('refuses a pack that needs a newer app', async () => {
    await server.publish([await pack('farm', ['pig'], { requires: { app: '2.0.0' } })]);
    const device = createDevice(server, { appVersion: '2.0.0' });
    const app = await device.open();
    await app.install(['farm']);
    const usb = { ...(await app.packFiles('farm')), trusted: true };
    await expect((await classroom.open()).installFromFile(usb)).rejects.toMatchObject({ code: 'incompatible' });
  });

  it('leaves nothing behind on a full device', async () => {
    await publishFarm('pig', 'goat', 'duck');
    const usb = await onUsb('farm');
    let count = 0;
    const storage = guardStorage(classroom.storage, (call) => {
      if (call === 'blobs.put' && ++count === 3) throw new StorageFullError();
    });
    const app = await classroom.open({ storage });
    await expect(app.installFromFile(usb)).rejects.toMatchObject({ code: 'storage-full' });
    expect(await classroom.storage.blobs.list()).toEqual([]);
    expect(await visiblePictures(app)).toEqual({ [CORE_PACK_ID]: ['cow', 'hen'] });
  });
});

describe('a USB drive during a download', () => {
  it('wins when it has the newer version', async () => {
    await publishFarm('pig', 'goat');
    const device = createDevice(server, { starter });
    const app = await device.open();
    await app.check();
    await publishFarm('pig', 'goat', 'duck');
    const usb = await onUsb('farm');
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    server.trouble = async (path) => {
      await held;
      return new Response(server.files.get(path));
    };
    const installing = app.install(['farm']);
    expect(await app.installFromFile(usb)).toBe('installed');
    release();
    expect(await installing).toBe(true);
    expect(await visiblePictures(app)).toMatchObject({ farm: ['duck', 'goat', 'pig'] });
    expect(app.getState().job).toBeNull();
    expect(await storedPictures(device.storage)).toEqual(['duck', 'goat', 'pig']);
  });
});
