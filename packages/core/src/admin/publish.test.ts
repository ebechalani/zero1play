import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { EngineLogic } from '../engine.ts';
import { packSigningPayload, releaseSigningPayload, zActivity, zReleaseManifest, zResource, type Channel, type ReleaseManifest } from '../schema/index.ts';
import { createSigningKey, sha256, verifyText, type Bytes } from '../util/hash.ts';
import { composePacks } from './compose.ts';
import { createPublisher, type PublishStore } from './publisher.ts';
import { AdminError, zPackItem, type AdminItem, type ItemKind } from './types.ts';

const time = '2026-01-01T00:00:00.000Z';
const text = (en: string) => ({ en, fr: `${en} (fr)`, ar: `${en} (ar)` });

/** The smallest engine there can be: show some pictures. */
const engine: EngineLogic<{ items: string[] }, string> = {
  id: 'memory', version: '1.2.0', name: text('Memory'), description: text('Pairs'),
  schema: z.object({ items: z.array(z.string()).default([]) }) as never,
  createConfig: ({ resources }) => ({ items: resources.map((resource) => resource.id) }),
  instructions: () => text('Find the pairs'),
  resourceIds: (config) => config.items,
  slots: [], settings: [],
  validate: (config) => (config.items.length < 2 ? [{ level: 'error', message: text('Too few pictures') }] : []),
  plan: (config) => config.items,
  suggest: () => ({ ideas: [], missing: [] }),
};
const engines = { memory: engine as unknown as EngineLogic };

const file = async (content: string) => {
  const bytes = new TextEncoder().encode(content);
  return { bytes, ref: { hash: await sha256(bytes), mime: 'image/svg+xml' as const, bytes: bytes.length } };
};
const item = <K extends ItemKind>(kind: K, id: string, data: object, extra: Partial<AdminItem> = {}): AdminItem =>
  ({ kind, id, version: 1, status: 'published', inCore: true, data: { id, ...data }, updatedAt: time, updatedBy: 'eddy', ...extra }) as AdminItem;
const resource = (id: string, image: object | null, extra: Partial<AdminItem> = {}, name: object = text(id)) =>
  item('resource', id, zResource.parse({ id, version: 1, kind: 'object', name, category: 'toys', image, createdAt: time, updatedAt: time }), extra);
const activity = (id: string, items: string[], extra: Partial<AdminItem> = {}, more: object = {}) =>
  item('activity', id, zActivity.parse({ schema: 1, id, version: 1, engine: { id: 'memory', version: '1.0.0' }, title: text(id), config: { items }, createdAt: time, updatedAt: time, ...more }), extra);
const pack = (id: string, data: object) => item('pack', id, zPackItem.parse({ id, name: text(id), description: text(id), ...data }));

async function setUp(items: AdminItem[]) {
  const files = new Map<string, Bytes>();
  for (const name of ['ball', 'kite', 'drum', 'gift']) {
    const { bytes, ref } = await file(`<svg>${name}</svg>`);
    files.set(ref.hash, bytes);
  }
  const records: { manifest: ReleaseManifest; restoredFrom: number | null; who: string }[] = [];
  const channels = new Map<string, Channel>();
  const order: string[] = [];
  const store: PublishStore = {
    items: async () => items,
    latest: async () => records.at(-1)?.manifest ?? null,
    release: async (number) => records.find((record) => record.manifest.release === number)?.manifest ?? null,
    readFile: async (hash) => files.get(hash),
    missing: async (hashes) => hashes.filter((hash) => !files.has(hash)),
    writeFile: async (hash, bytes) => void (order.push('file'), files.set(hash, bytes)),
    writeChannel: async (channel) => void (order.push('channel'), channels.set(channel.channel, channel)),
    record: async ({ manifest, restoredFrom, who }) => {
      if (records.some((record) => record.manifest.release === manifest.release)) throw new AdminError('busy', 'Taken');
      order.push('record');
      records.push({ manifest, restoredFrom, who });
    },
  };
  const key = await createSigningKey();
  const publisher = createPublisher({ store, engines, signingKey: key, now: () => time });
  const image = async (name: string) => (await file(`<svg>${name}</svg>`)).ref;
  return { items, files, records, channels, order, store, publisher, key, image };
}
const library = async () => {
  const image = async (name: string) => (await file(`<svg>${name}</svg>`)).ref;
  return [resource('ball', await image('ball')), resource('kite', await image('kite')), activity('toys', ['ball', 'kite'])];
};
const messages = (problems: { message: { en?: string } }[]) => problems.map((problem) => problem.message.en);
const packOf = (items: AdminItem[], id: string) => composePacks({ items, engines }).packs.find((entry) => entry.id === id)!;

describe('composing packs', () => {
  it('puts the core library into the core pack and frees activities from snapshots', async () => {
    const { packs, problems } = composePacks({ items: await library(), engines });
    expect(problems).toEqual([]);
    expect(packs).toHaveLength(1);
    expect(packs[0]).toMatchObject({ id: 'zero1-core', type: 'core' });
    expect(packs[0].resources.map((entry) => entry.id)).toEqual(['ball', 'kite']);
    expect(packs[0].activities[0]).toMatchObject({ engine: { version: '1.2.0' }, snapshots: [], origin: 'zero1' });
  });
  it('gives a themed pack everything it needs, and keeps it out of the core library', async () => {
    const gift = resource('gift', (await file('<svg>gift</svg>')).ref, { inCore: false });
    const items = [...(await library()), gift, activity('presents', ['gift', 'ball'], { inCore: false }), pack('pack-christmas', { activityIds: ['presents'], coverId: 'gift' })];
    const christmas = packOf(items, 'pack-christmas');
    expect(christmas.resources.map((entry) => entry.id)).toEqual(['ball', 'gift']);
    expect(christmas.cover?.hash).toBe((await file('<svg>gift</svg>')).ref.hash);
    expect(christmas.printables).toHaveLength(1);
    expect(packOf(items, 'zero1-core').resources.map((entry) => entry.id)).not.toContain('gift');
    expect(packOf(items, 'zero1-core').activities.map((entry) => entry.id)).toEqual(['toys']);
  });
  it('leaves drafts out, and refuses a published activity that needs one', async () => {
    const items = await library();
    items[1] = { ...items[1], status: 'draft' };
    const { packs, problems } = composePacks({ items, engines });
    expect(packs[0].resources.map((entry) => entry.id)).toEqual(['ball']);
    expect(problems[0]).toMatchObject({ level: 'error', kind: 'activity', id: 'toys' });
    expect(problems[0].message.fr).toContain('brouillon');
  });
  it('keeps a hidden picture for activities that use it, marked as hidden', async () => {
    const items = await library();
    items[1] = { ...items[1], status: 'hidden' };
    const { packs, problems } = composePacks({ items, engines });
    expect(problems).toEqual([]);
    expect(packs[0].resources.find((entry) => entry.id === 'kite')?.status).toBe('hidden');
  });
  it('names what is wrong: no picture, missing names, unfinished games, unknown engines, empty packs', async () => {
    const image = (await file('<svg>ball</svg>')).ref;
    const items = [
      resource('ball', null), resource('kite', image, {}, { en: 'kite' }),
      activity('lonely', ['ball']), activity('future', ['ball', 'kite'], {}, { engine: { id: 'hologram', version: '1.0.0' } }),
      pack('pack-empty', {}),
    ];
    const said = messages(composePacks({ items, engines }).problems).join('\n');
    for (const part of ['"ball" has no picture', 'has no name in: FR, AR', 'lonely: Too few pictures', 'does not exist: hologram', '"pack-empty" is empty']) expect(said).toContain(part);
  });
  it('ignores broken drafts but reports broken published items', async () => {
    const broken = { name: 5 };
    expect(composePacks({ items: [item('resource', 'x', broken, { status: 'draft' })], engines }).problems).toEqual([]);
    expect(composePacks({ items: [item('resource', 'x', broken)], engines }).problems[0]).toMatchObject({ level: 'error', id: 'x' });
  });
  it('shortens lessons whose activities are not published, and refuses broken stories', async () => {
    const items = [
      ...(await library()),
      item('sequence', 'lesson', { schema: 1, version: 1, title: text('Lesson'), steps: [{ activityId: 'toys' }, { activityId: 'gone' }], createdAt: time, updatedAt: time }),
      item('mission', 'story', { schema: 1, version: 1, title: text('Story'), startId: 'a', scenes: [{ id: 'a', type: 'activity', activityId: 'gone', next: null }], createdAt: time, updatedAt: time }),
    ];
    const { packs, problems } = composePacks({ items, engines });
    expect(packs[0].sequences[0].steps).toHaveLength(1);
    expect(packs[0].missions).toEqual([]);
    expect(problems.map((problem) => problem.level)).toEqual(['warning', 'error']);
  });
});

describe('publishing', () => {
  it('publishes files first, then the record, the channel last, all signed', async () => {
    const world = await setUp(await library());
    const release = await world.publisher.publish({ title: text('First'), notes: {}, who: 'Eddy' });
    expect(release).toMatchObject({ release: 1, title: text('First') });
    expect(world.order).toEqual(['file', 'file', 'record', 'channel']);

    const channel = world.channels.get('stable')!;
    const keys = { [world.key.keyId]: world.key.publicKey };
    expect(await verifyText(releaseSigningPayload(channel), channel.signature!, keys)).toBe(true);
    const manifest = zReleaseManifest.parse(JSON.parse(new TextDecoder().decode(world.files.get(channel.manifest.hash))));
    expect(manifest).toEqual(release);
    for (const summary of manifest.packs) {
      expect(await verifyText(packSigningPayload(summary), summary.signature!, keys)).toBe(true);
      expect(await sha256(world.files.get(summary.manifest.hash)!)).toBe(summary.manifest.hash);
    }
  });
  it('tells beforehand what will change and how much devices will download', async () => {
    const world = await setUp(await library());
    expect(await world.publisher.preview()).toMatchObject({ nextRelease: 1, problems: [], packs: [{ id: 'zero1-core', change: 'new', fromVersion: null, toVersion: 1 }] });
    await world.publisher.publish({ title: {}, notes: {}, who: 'Eddy' });
    expect(await world.publisher.preview()).toMatchObject({ nextRelease: 2, changes: [], packs: [{ change: 'unchanged', downloadBytes: 0 }] });

    const drum = await world.image('drum');
    world.items.push(resource('drum', drum));
    const preview = await world.publisher.preview();
    expect(preview.changes).toEqual([{ kind: 'resource', added: ['drum'], changed: [], removed: [] }]);
    const [core] = preview.packs;
    expect(core).toMatchObject({ change: 'updated', fromVersion: 1, toVersion: 2 });
    // The new picture and the new manifest, but not the pictures devices have already.
    expect(core.downloadBytes).toBeGreaterThan(drum.bytes);
    expect(world.records).toHaveLength(1);
  });
  it('sees no change where only the order of the fields differs', async () => {
    const world = await setUp(await library());
    // Published files have sorted fields, also inside of data that the schema leaves open.
    const preset = { rows: 3, levels: { 2: { walls: 2, cols: 5 }, 1: { walls: 1, cols: 4 } } };
    world.items.push(item('template', 'maze', { engineId: 'memory', name: text('Maze'), description: text('A maze'), group: 'logic', preset }));
    await world.publisher.publish({ title: {}, notes: {}, who: 'Eddy' });
    expect((await world.publisher.preview()).changes).toEqual([]);
    const maze = world.items.at(-1)!;
    maze.data = { ...maze.data, preset: { ...preset, rows: 4 } } as typeof maze.data;
    expect((await world.publisher.preview()).changes).toEqual([{ kind: 'template', added: [], changed: ['maze'], removed: [] }]);
  });
  it('refuses content with errors and files that are not in storage', async () => {
    const world = await setUp([resource('ball', null)]);
    await expect(world.publisher.publish({ title: {}, notes: {}, who: 'Eddy' })).rejects.toMatchObject({ code: 'invalid' });
    const lost = await setUp([resource('ghost', { hash: 'f'.repeat(64), mime: 'image/png', bytes: 5, name: 'ghost.png' })]);
    expect(messages((await lost.publisher.preview()).problems)).toEqual(['The file "ghost.png" is missing. Upload it again.']);
    await expect(lost.publisher.publish({ title: {}, notes: {}, who: 'Eddy' })).rejects.toMatchObject({ code: 'invalid' });
    expect(lost.channels.size + lost.records.length).toBe(0);
  });
  it('brings back an earlier release as a new one, without touching drafts', async () => {
    const world = await setUp(await library());
    const first = await world.publisher.publish({ title: text('First'), notes: {}, who: 'Eddy' });
    world.items.splice(1, 2);
    const second = await world.publisher.publish({ title: text('Oops'), notes: {}, who: 'Wissam' });
    expect(second.packs[0]).toMatchObject({ version: 2, counts: { resources: 1, activities: 0 } });
    const third = await world.publisher.restore(1, 'Eddy');
    expect(third).toMatchObject({ release: 3, title: text('First') });
    expect(third.packs[0]).toMatchObject({ version: 3, counts: first.packs[0].counts });
    expect(world.records.at(-1)).toMatchObject({ restoredFrom: 1, who: 'Eddy' });
    expect(world.items).toHaveLength(1);
    await expect(world.publisher.restore(9, 'Eddy')).rejects.toMatchObject({ code: 'not-found' });
  });
  it('lets only one of two people publish the same release', async () => {
    const world = await setUp(await library());
    const results = await Promise.allSettled([1, 2].map(() => world.publisher.publish({ title: {}, notes: {}, who: 'Eddy' })));
    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(world.records).toHaveLength(1);
  });
  it('offers a secret preview that nobody else sees', async () => {
    const world = await setUp(await library());
    const { channel, expiresAt } = await world.publisher.tryOut();
    expect(channel).toMatch(/^preview-[0-9a-f]{32}$/);
    expect(expiresAt).toBe('2026-01-02T00:00:00.000Z');
    expect([...world.channels.keys()]).toEqual([channel]);
    expect(world.records).toHaveLength(0);
  });
});
