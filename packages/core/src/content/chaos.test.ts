import { beforeAll, describe, expect, it } from 'vitest';
import { CORE_PACK_ID } from '../schema/index.ts';
import { StorageFullError } from '../storage/errors.ts';
import { createMemoryStorage } from '../storage/memory.ts';
import { STORE_NAMES, type ZeroStorage } from '../storage/types.ts';
import { createRng } from '../util/rng.ts';
import type { PackDraft } from './builder.ts';
import { ContentError } from './errors.ts';
import { collectHashes } from './files.ts';
import { CONTENT_KEYS } from './keys.ts';
import { stableBytes } from './stable-json.ts';
import {
  activity,
  bytesOf,
  core,
  createDevice,
  createTestServer,
  guardStorage,
  pack,
  picture,
  picturesIn,
  resource,
  starterOf,
  type TestServer,
} from './test-kit.ts';
import type { ContentManager, PackFile, StarterPack } from './types.ts';

/* These tests do not know what can go wrong. They break things everywhere and look
   whether the promises still hold. */

async function copyStorage(from: ZeroStorage): Promise<ZeroStorage> {
  const to = createMemoryStorage();
  for (const name of STORE_NAMES) await to.docs(name).putMany((await from.docs(name).getAll()) as never[]);
  for (const { hash } of await from.blobs.list()) await to.blobs.put(hash, (await from.blobs.get(hash))!);
  for (const key of Object.values(CONTENT_KEYS)) await to.kv.set(key, await from.kv.get(key));
  return to;
}

/**
 * The promises: everything that is on screen has its files, and so has everything
 * a teacher has saved. Looks at a single moment, so it can be asked at any time.
 */
async function expectComplete(app: ContentManager, storage: ZeroStorage, starter: StarterPack): Promise<void> {
  const { installed } = app.getState();
  const [files, saved] = await Promise.all([storage.blobs.list(), storage.docs('activities').getAll()]);
  const stored = new Set(files.map(({ hash }) => hash));
  const lost = [...collectHashes(saved)].filter((hash) => !stored.has(hash));
  for (const { manifest } of installed) lost.push(...manifest.files.map(({ hash }) => hash).filter((hash) => !stored.has(hash) && !starter.hasFile(hash)));
  if (lost.length > 0) throw new Error(`Lost: ${picturesIn(lost).join(', ')}`);
}

const teachersWork = async () => activity('mine', ['lion'], { origin: 'teacher', snapshots: [resource('lion', { image: await picture('lion') })] });
const isWrite = (call: string) => /^atomic$|\.(put|putMany|delete|deleteMany|clear|set)$/.test(call);

describe('a power cut or an error at every single write', () => {
  let server: TestServer;
  let starter: StarterPack;
  let before: ZeroStorage;

  beforeAll(async () => {
    server = await createTestServer();
    starter = starterOf(await server.publish([await core(['cow', 'hen'])]));
    await server.publish([await core(['cow', 'hen', 'pig']), await pack('zoo', ['lion', 'cow'])]);
    const device = createDevice(server, { starter });
    await (await device.open()).install([CORE_PACK_ID, 'zoo']);
    await (await device.open()).cleanUp();
    await device.storage.docs('activities').put(await teachersWork());
    before = device.storage;
    await server.publish([await core(['cow/new', 'pig/new', 'fox']), await pack('zoo', ['panda', 'fox']), await pack('space', ['moon'])]);
  });

  /** A normal day: an update, a new pack, a new start, some tidying up. Whoever sees an error goes on with something else. */
  async function normalDay(start: () => Promise<ContentManager>): Promise<void> {
    const goOn = () => {};
    const app = await start();
    await app.check().catch(goOn);
    await app.install([CORE_PACK_ID, 'zoo']).catch(goOn);
    await app.install(['space']).catch(goOn);
    const next = await start();
    await next.remove('space').catch(goOn);
    await next.cleanUp().catch(goOn);
    await next.rollback().catch(goOn);
  }

  /** Lives through the day, with trouble at the write with this number. Resolves to false when the day was shorter. */
  async function dayWithTrouble(number: number, error: Error | null): Promise<boolean> {
    const storage = await copyStorage(before);
    let writes = 0;
    let cutPower = () => {};
    const powerCut = new Promise<void>((resolve) => (cutPower = resolve));
    const troubled = guardStorage(storage, (call) => {
      if (!isWrite(call) || ++writes !== number) return undefined;
      if (error) throw error;
      cutPower();
      return new Promise(() => {});
    });
    const device = createDevice(server, { starter });
    await Promise.race([normalDay(() => device.open({ storage: troubled })), powerCut]);

    const app = await device.open({ storage });
    await expectComplete(app, storage, starter);
    // Both packs belong to one update. There is no moment with only one of them. Where the
    // update failed, the rollback at the end of the day took back the one before it.
    const { [CORE_PACK_ID]: coreVersion, zoo } = Object.fromEntries(app.getState().installed.map(({ id, summary }) => [id, summary.version]));
    expect([[1, 1], [2, 1], [3, 2]], `after write ${number}`).toContainEqual([coreVersion, zoo]);
    // From here everything can be brought in order again.
    const { updates, rolledBack, available } = (await app.check())!;
    await app.install([...updates, ...rolledBack, ...available].map(({ summary }) => summary.id));
    expect(app.getState()).toMatchObject({ job: null, error: null, offer: { updates: [], available: [], rolledBack: [] } });
    await expectComplete(app, storage, starter);
    const last = await device.open({ storage });
    await last.cleanUp();
    await expectComplete(last, storage, starter);
    const documents = await Promise.all((['packs', 'previousPacks', 'activities'] as const).map((name) => storage.docs(name).getAll()));
    const needed = collectHashes(documents);
    expect((await storage.blobs.list()).filter(({ hash }) => !needed.has(hash))).toEqual([]);
    return writes >= number;
  }

  it.each([
    ['a power cut', null],
    ['an error', new Error('The disk has a problem')],
    ['a full disk', new StorageFullError()],
  ])('%s', async (_, error) => {
    let number = 1;
    while (await dayWithTrouble(number, error)) number++;
    expect(number).toBeGreaterThan(20);
  }, 60_000);
});

describe('weeks in which everything happens at once', () => {
  const PICTURES = ['cow', 'hen', 'pig', 'lion', 'owl', 'fox', 'moon', 'sun', 'panda', 'tiger', 'cow/2', 'pig/2'];
  const THEMED = ['farm', 'zoo', 'space'];
  const DAYS = 40;
  /** After a larger change of the updater, run a few hundred: `CHAOS_WEEKS=300 npx vitest run packages/core/src/content/chaos.test.ts`. */
  const WEEKS = Number(process.env.CHAOS_WEEKS ?? 25);

  it.concurrent.each(Array.from({ length: WEEKS }, (_, index) => index + 1))('week %i', async (seed) => {
    const rng = createRng(seed);
    const server = await createTestServer();
    const usbDrives: PackFile[] = [];
    const publish = async () => {
      const draft = (id: string) => {
        const pictures = new Map(rng.sample(PICTURES, rng.int(1, 5)).map((name) => [name.split('/')[0], name]));
        const app = rng.next() < 0.1 ? '2.0.0' : '1.0.0';
        return pack(id, [...pictures.values()], id === CORE_PACK_ID ? {} : { requires: { app } });
      };
      const packs: PackDraft[] = await Promise.all([CORE_PACK_ID, ...rng.sample(THEMED, rng.int(1, 3))].map(draft));
      const { release, manifests } = await server.publish(packs);
      for (const [index, manifest] of manifests.entries()) {
        const files = new Map(manifest.files.map((file) => [file.hash, { bytes: bytesOf(file), mime: file.mime }]));
        usbDrives.push({ summary: release.packs[index], manifest, manifestBytes: stableBytes(manifest), files, trusted: true });
      }
    };
    // Every second app has packs inside as well. One of them is never published again.
    const inside = seed % 2 === 0 ? ['zoo', 'sea'] : [];
    const starter = starterOf(await server.publish([await core(['cow', 'hen']), await pack('zoo', ['lion', 'cow']), await pack('sea', ['whale'])]), ...inside);
    await publish();

    let isCalm = false;
    server.trouble = async (path, signal) => {
      const luck = isCalm ? 1 : rng.next();
      await new Promise((resolve) => setTimeout(resolve, isCalm ? 0 : rng.int(0, 2)));
      if (luck < 0.02) return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
      if (luck < 0.05) throw new TypeError('Failed to fetch');
      if (luck < 0.08) return new Response('', { status: 503 });
      if (luck < 0.1) return new Response('damaged');
      return new Response(server.files.get(path) ?? null, { status: server.files.has(path) ? 200 : 404 });
    };

    /** Files that the teacher has used since the start of the app. */
    const touched = new Set<string>();
    const device = createDevice(server, { starter, client: server.client({ timeoutMs: 30 }), protectedFiles: () => touched });
    const { storage } = device;
    const problems: unknown[] = [];
    const note = (error: unknown) => void problems.push(error);
    let app!: ContentManager;
    /** What a browser does to large values now and then. */
    const loseSomething = async () => {
      const docs = storage.docs(rng.pick(['packs', 'previousPacks'] as const));
      const doc = await docs.get(rng.pick([CORE_PACK_ID, ...THEMED]));
      if (!doc) return;
      await docs.delete(doc.id);
      if (rng.next() < 0.5) await storage.blobs.delete([doc.summary.manifest.hash]);
    };
    const start = async (isGoodStart: boolean) => {
      // From here on the one before is gone, and everybody uses the new one.
      const mine = device.start({
        storage: guardStorage(storage, (call) => {
          const luck = isCalm ? 1 : rng.next();
          if (isWrite(call) && luck < 0.02) throw luck < 0.01 ? new StorageFullError() : new Error('The disk has a problem');
        }),
      });
      app = mine;
      // At every single moment.
      mine.subscribe(() => void (app === mine && expectComplete(mine, storage, starter).catch(note)));
      await mine.load();
      if (isGoodStart) await mine.confirmHealthy();
    };
    const save = async (id: string) => {
      const names = rng.sample(PICTURES, 2);
      const files = await Promise.all(names.map((name) => picture(name)));
      for (const { hash } of files) touched.add(hash);
      for (const file of files) await storage.blobs.put(file.hash, { bytes: bytesOf(file), mime: file.mime });
      await new Promise((resolve) => setTimeout(resolve, rng.int(0, 3)));
      const snapshots = files.map((image, index) => resource(`mine-${index}`, { image }));
      await storage.docs('activities').put(activity(id, [], { snapshots }));
    };

    await start(true);
    for (let day = 0; day < DAYS; day++) {
      const id = rng.pick([CORE_PACK_ID, ...THEMED]);
      const deeds: (() => Promise<unknown>)[] = [
        () => app.check(),
        () => app.check(),
        () => app.install([id]),
        () => app.install(app.getState().offer?.updates.map(({ summary }) => summary.id) ?? []),
        () => app.install([CORE_PACK_ID, id]),
        () => app.resume(),
        () => app.resume(),
        () => app.pause(),
        () => app.cancel(),
        () => app.rollback(),
        () => app.cleanUp(),
        () => app.cleanUp(),
        () => app.remove(rng.pick(THEMED.filter((packId) => !inside.includes(packId)))),
        () => app.packFiles(id),
        () => app.installFromFile(rng.pick(usbDrives)),
        () => save(rng.pick(['a', 'b'])),
        () => storage.docs('activities').delete(rng.pick(['a', 'b'])),
        publish,
        () => start(rng.next() < 0.7),
        async () => {
          await loseSomething();
          await start(true);
        },
      ];
      const work = rng.pick(deeds)().catch((error: unknown) => {
        if (!(error instanceof ContentError)) note(error);
      });
      // Sometimes the next thing happens before this one is done. An app that was closed never gets done.
      await Promise.race([work, new Promise((resolve) => setTimeout(resolve, rng.pick([0, 0, 3, 40])))]);
      await expectComplete(app, storage, starter).catch(note);
      expect(problems, `day ${day}`).toEqual([]);
      expect(app.getState().installed.map((installed) => installed.id)).toEqual(expect.arrayContaining(app.getState().ready ? [CORE_PACK_ID, ...inside] : []));
    }

    // In the end everything can be brought in order.
    isCalm = true;
    await new Promise((resolve) => setTimeout(resolve, 10));
    touched.clear();
    await start(true);
    await start(true);
    await app.cancel();
    const offer = (await app.check())!;
    const wanted = [...offer.updates, ...offer.rolledBack, ...offer.available].filter(({ compatible }) => compatible);
    expect(await app.install(wanted.map(({ summary }) => summary.id))).toBe(true);
    for (const list of [app.getState().offer!.updates, app.getState().offer!.available]) expect(list.filter(({ compatible }) => compatible)).toEqual([]);
    await start(true);
    await app.cleanUp();
    await expectComplete(app, storage, starter);
    expect(app.getState()).toMatchObject({ job: null, error: null });
    const documents = await Promise.all((['packs', 'previousPacks', 'activities'] as const).map((name) => storage.docs(name).getAll()));
    const needed = collectHashes(documents);
    expect(picturesIn((await storage.blobs.list()).map(({ hash }) => hash).filter((hash) => !needed.has(hash)))).toEqual([]);
    expect(problems).toEqual([]);
  });
});
