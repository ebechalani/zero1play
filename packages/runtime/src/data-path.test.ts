// @vitest-environment happy-dom
/* The way of a picture, from the desk of an administrator to a child on a computer without the internet. */
import { createSilentEngine } from '@zero1/audio';
import {
  buildRelease,
  contentPaths,
  CORE_PACK_ID,
  createActivity,
  createMemoryStorage,
  createSigningKey,
  planActivity,
  prepareUpload,
  resourceFiles,
  signRelease,
  withSnapshots,
  zCatalog,
  zResource,
  type BuiltRelease,
  type PackDraft,
  type PlayResult,
  type Resource,
  type ZeroStorage,
} from '@zero1/core';
import { png } from '@zero1/core/file/fixtures.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { expect, it, vi } from 'vitest';
import { createApp } from './app.ts';
import { createSignal, type AppUpdate, type Platform } from './platform/index.ts';
import { starterFileName } from './starter.ts';

const NOW = '2026-05-20T10:00:00.000Z';
const json = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

/** Everything that can be reached over the network, by address. */
const internet = new Map<string, Uint8Array<ArrayBuffer>>();
let isOnline = true;
vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
  const address = String(input);
  // What ships inside the app is always there.
  if (!isOnline && !address.startsWith('https://app.test/')) throw new TypeError('Failed to fetch');
  const file = internet.get(address);
  return file ? new Response(file) : new Response('Not found', { status: 404 });
});

const { keyId, publicKey, privateKey } = await createSigningKey();

/** What the portal makes of a picture that somebody uploads. */
async function drawn(id: string, width: number): Promise<Resource> {
  const { file, bytes } = await prepareUpload(png(width, 100), `${id}.png`);
  internet.set(`https://content.test/${contentPaths.file(file.hash)}`, bytes);
  return zResource.parse({ id, version: 1, kind: 'animal', name: { en: id }, category: 'animals', image: file, createdAt: NOW, updatedAt: NOW });
}

/** What the portal does when somebody publishes. */
async function publish(resources: Resource[], previous: BuiltRelease | null): Promise<BuiltRelease> {
  const core: PackDraft = {
    schema: 1, id: CORE_PACK_ID, type: 'core', name: { en: 'Zero1 Play' }, description: {}, color: '#2563EB', cover: null, ageRange: [3, 12], languages: ['en'],
    resources, activities: [], sequences: [], missions: [], printables: [],
    catalog: zCatalog.parse({ rewards: [{ id: 'first-steps', type: 'badge', name: { en: 'First steps' }, description: {}, rule: { kind: 'activities', count: 1 } }] }),
  };
  const built = await signRelease(await buildRelease({ packs: [core], previous, title: { en: 'New animals' }, notes: {}, now: NOW }), privateKey, keyId);
  for (const { hash, bytes } of built.files) internet.set(`https://content.test/${contentPaths.file(hash)}`, bytes);
  internet.set(`https://content.test/${contentPaths.channel('stable')}`, json(built.channel));
  return built;
}

/** What the build of the app does with the newest release. */
function ship({ release, manifests }: BuiltRelease) {
  const [summary] = release.packs;
  const files = [{ hash: summary.manifest.hash, mime: 'application/json' as const }, ...manifests[0].files];
  internet.set('https://app.test/starter/index.json', json({ release, summary }));
  for (const file of files) internet.set(`https://app.test/starter/files/${starterFileName(file)}`, internet.get(`https://content.test/${contentPaths.file(file.hash)}`)!);
}

function start(storage: ZeroStorage) {
  const platform: Platform = {
    kind: 'desktop',
    installed: true,
    openStorage: async () => ({ storage, durable: true }),
    saveFile: async () => 'saved',
    pickFiles: async () => [],
    onFilesOpened: () => () => {},
    fullscreen: { ...createSignal(false), supported: false, set: async () => {} },
    online: createSignal(isOnline),
    offlineReady: createSignal(true),
    appInstall: createSignal(null),
    appUpdate: { ...createSignal<AppUpdate | null>(null), supported: false, check: async () => {} },
  };
  return createApp({
    platform, appVersion: '1.0.0', engines: ENGINES, contentUrl: 'https://content.test/', trustedKeys: { [keyId]: publicKey }, starterUrl: 'https://app.test/starter/', audio: createSilentEngine(),
  });
}

it('a picture that was uploaded today is played by a child without the internet', async () => {
  const farm = await Promise.all(['cow', 'pig', 'hen', 'duck', 'cat'].map((name, i) => drawn(name, 100 + i)));
  const first = await publish(farm, null);
  ship(first);

  // A teacher starts the app, and the portal publishes a lion.
  const teacher = await start(createMemoryStorage());
  await teacher.started();
  const lion = await drawn('lion', 200);
  await publish([...farm, lion], first);
  const offer = await teacher.content.check();
  expect(offer!.updates.map(({ summary }) => summary.id)).toEqual([CORE_PACK_ID]);
  expect(teacher.library.resource('lion')).toBeUndefined();
  expect(await teacher.content.install([CORE_PACK_ID])).toBe(true);
  expect(teacher.library.resource('lion')).toEqual(lion);
  expect((await teacher.library.fileBytes(lion.image!))!.bytes).toEqual(png(200, 100));

  // The teacher makes a game with it and takes it to a computer that has never heard of lions.
  const { library } = teacher;
  const made = createActivity({ engine: ENGINES.memory, resources: library.resources(), catalog: library.catalog, lang: 'en', title: 'My animals', now: NOW, id: 'my-animals' });
  const saved = await teacher.workshop.save(made);
  expect(saved.snapshots).toHaveLength(6);
  const { bytes, fileName, omitted } = await teacher.workshop.exportActivities([saved]);
  expect([fileName, omitted]).toEqual(['My_animals.zero1', []]);

  isOnline = false;
  const memory = createMemoryStorage();
  const classroom = await start(memory);
  await classroom.started();
  expect(classroom.library.resource('lion')).toBeUndefined();
  const opened = await classroom.openFile(bytes);
  expect(opened).toMatchObject({ kind: 'activities', missing: [], warnings: [], activities: [{ id: 'my-animals', title: { en: 'My animals' } }] });

  // A child plays it at the middle level: six pairs, and every picture is there.
  const maya = await classroom.profiles.create({ name: 'Maya', avatar: { id: 'fox', color: 'blue', accessory: null } });
  await classroom.profiles.select(maya.id);
  const activity = classroom.workshop.activity('my-animals')!;
  const content = withSnapshots(classroom.library, activity.snapshots);
  const { rounds } = planActivity(activity, ENGINES, content, { lang: 'en', numerals: 'western', difficulty: 2, seed: 42 });
  const cards = (rounds as { cards: { resourceId: string }[] }[]).flatMap((round) => round.cards.map(({ resourceId }) => resourceId));
  expect(cards).toHaveLength(12);
  expect(new Set(cards)).toEqual(new Set([...farm, lion].map(({ id }) => id)));
  for (const id of new Set(cards)) {
    for (const file of resourceFiles(content.resource(id)!)) expect(await classroom.library.fileUrl(file)).toMatch(/^(blob:|https:\/\/app\.test\/)/);
  }
  const play: PlayResult = { activity, difficulty: 2, startedAt: NOW, durationMs: 90_000, completed: true, rounds: 1, firstTry: 6, questions: 6, mistakes: 0, hints: 0, missed: ['lion'] };
  const outcome = await classroom.progress.finish(play);
  expect(outcome).toMatchObject({ attempt: { stars: 3, activityId: 'my-animals' }, rewards: [{ id: 'first-steps' }] });

  // The next morning everything is still there.
  const tomorrow = await start(memory);
  await tomorrow.started();
  expect(tomorrow.workshop.activity('my-animals')).toEqual(activity);
  expect(tomorrow.profiles.active()).toMatchObject({ name: 'Maya', rewards: [{ id: 'first-steps' }] });
  expect(tomorrow.progress.getState().attempts).toEqual([outcome!.attempt]);
  expect((await tomorrow.library.fileBytes(lion.image!))!.bytes).toEqual(png(200, 100));
});
