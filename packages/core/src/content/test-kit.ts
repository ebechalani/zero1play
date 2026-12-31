import {
  contentPaths,
  CORE_PACK_ID,
  zActivity,
  zResource,
  zSequence,
  type Activity,
  type FileRef,
  type Resource,
  type Sequence,
} from '../schema/index.ts';
import { createMemoryStorage } from '../storage/memory.ts';
import type { WriteOp, ZeroStorage } from '../storage/types.ts';
import { createSigningKey, sha256, toBytes, type Bytes, type TrustedKeys } from '../util/hash.ts';
import { buildRelease, signRelease, type BuiltRelease, type PackDraft } from './builder.ts';
import { createContentClient, type ContentClient, type ContentClientOptions } from './client.ts';
import { createContentManager } from './manager.ts';
import { stableBytes } from './stable-json.ts';
import type { ContentManager, ContentManagerOptions, StarterPack } from './types.ts';

/* Content, a server and a device to play with. Used by tests only. */

export const NOW = '2026-05-20T10:00:00.000Z';

const drawings = new Map<string, { name: string; bytes: Bytes }>();

/** How a WebP picture of 64 by 64 pixels begins, which is all that the readers of files look at. */
const WEBP = 'RIFF\0\0\0\0WEBPVP8X\x0a\0\0\0\0\0\0\0\x3f\0\0\x3f\0\0';

/** A picture without pixels. The same name and size always give the same file. */
export async function picture(name: string, size = 100): Promise<FileRef> {
  const bytes = toBytes(new TextEncoder().encode(WEBP + `${name} `.repeat(size)).slice(0, size));
  const hash = await sha256(bytes);
  drawings.set(hash, { name, bytes });
  return { hash, mime: 'image/webp', bytes: size };
}

export function bytesOf({ hash }: { hash: string }): Bytes {
  return drawings.get(hash)!.bytes;
}

/** The names of the pictures among these hashes or paths. */
export function picturesIn(files: Iterable<string>): string[] {
  return [...files].flatMap((file) => drawings.get(file.slice(-64))?.name ?? []);
}

export function resource(id: string, changes: Partial<Resource> = {}): Resource {
  return zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'things', createdAt: NOW, updatedAt: NOW, ...changes });
}

export function activity(id: string, resourceIds: string[] = [], changes: Partial<Activity> = {}): Activity {
  const engine = { id: 'memory', version: '1.0.0' };
  return zActivity.parse({ schema: 1, id, version: 1, engine, title: { en: id }, config: { cards: resourceIds }, createdAt: NOW, updatedAt: NOW, ...changes });
}

export function lesson(id: string, activityIds: string[]): Sequence {
  const steps = activityIds.map((activityId) => ({ activityId }));
  return zSequence.parse({ schema: 1, id, version: 1, title: { en: id }, steps, createdAt: NOW, updatedAt: NOW });
}

/**
 * A pack with one resource per picture, and an activity that uses them all. The
 * picture `cow/red` belongs to the resource `cow`, so it replaces the picture `cow`.
 */
export async function pack(id: string, pictures: string[], changes: Partial<PackDraft> = {}): Promise<PackDraft> {
  const resources = await Promise.all(pictures.map(async (name) => resource(name.split('/')[0], { image: await picture(name) })));
  return {
    schema: 1,
    id,
    type: id === CORE_PACK_ID ? 'core' : 'themed',
    name: { en: id },
    description: {},
    color: '#2563EB',
    cover: null,
    ageRange: [3, 12],
    languages: ['en', 'fr', 'ar'],
    resources,
    activities: [activity(`${id}-game`, resources.map((item) => item.id))],
    sequences: [],
    missions: [],
    printables: [],
    catalog: null,
    ...changes,
  };
}

export const core = (pictures: string[], changes?: Partial<PackDraft>) => pack(CORE_PACK_ID, pictures, changes);

export interface TestServer {
  trustedKeys: TrustedKeys;
  /** Everything that is stored, by path. Tests may damage it. */
  files: Map<string, Bytes>;
  /** The path of every request so far. */
  requests: string[];
  /** Answers in place of the server when it returns something. */
  trouble: ((path: string, signal: AbortSignal) => Response | undefined | Promise<Response | undefined>) | null;
  fetch: typeof fetch;
  client(options?: Partial<ContentClientOptions>): ContentClient;
  publish(packs: PackDraft[], options?: { channel?: string }): Promise<BuiltRelease>;
  /** Signs a release and puts it online, whatever is in it. */
  release(built: BuiltRelease): Promise<BuiltRelease>;
}

export async function createTestServer(): Promise<TestServer> {
  const { keyId, publicKey, privateKey } = await createSigningKey();
  let latest: BuiltRelease | null = null;
  const server: TestServer = {
    trustedKeys: { [keyId]: publicKey },
    files: new Map(),
    requests: [],
    trouble: null,
    async fetch(input, init) {
      const path = new URL(String(input)).pathname.slice(1);
      server.requests.push(path);
      const answer = await server.trouble?.(path, init!.signal!);
      if (answer) return answer;
      const bytes = server.files.get(path);
      return bytes ? new Response(bytes) : new Response('Not found', { status: 404 });
    },
    client: (options) => createContentClient({ baseUrl: 'https://content.test/', fetch: server.fetch, retryDelaysMs: [0, 0], ...options }),
    publish: async (packs, { channel } = {}) =>
      server.release(await buildRelease({ packs, previous: latest, title: { en: 'News' }, notes: {}, now: NOW, channel })),
    async release(built) {
      latest = await signRelease(built, privateKey, keyId);
      for (const file of latest.referencedFiles) server.files.set(contentPaths.file(file.hash), bytesOf(file));
      for (const file of latest.files) server.files.set(contentPaths.file(file.hash), file.bytes);
      server.files.set(contentPaths.channel(latest.channel.channel), stableBytes(latest.channel));
      return latest;
    },
  };
  return server;
}

/** What ships inside an app: the core pack of a release, and the themed packs that are named. */
export function starterOf({ release, manifests }: BuiltRelease, ...themed: string[]): StarterPack {
  const inside = [CORE_PACK_ID, ...themed].map((packId) => ({
    summary: release.packs.find(({ id }) => id === packId)!,
    manifest: manifests.find(({ id }) => id === packId)!,
  }));
  const [collection, ...packs] = inside;
  const files = new Map(inside.flatMap(({ manifest }) => manifest.files).map((file) => [file.hash, file]));
  return {
    release,
    ...collection,
    packs,
    hasFile: (hash) => files.has(hash),
    readFile: async (hash) => ({ bytes: bytesOf(files.get(hash)!), mime: files.get(hash)!.mime }),
  };
}

/** Asks `gate` before every call. It may throw, or keep the call waiting forever. */
export function guardStorage(storage: ZeroStorage, gate: (call: string, args: unknown[]) => void | Promise<void>): ZeroStorage {
  const guard = <T extends object>(name: string, target: T): T =>
    Object.fromEntries(
      Object.entries(target).map(([key, call]) => [
        key,
        async (...args: unknown[]) => {
          await gate(`${name}${key}`, args);
          return (call as (...args: unknown[]) => unknown)(...args);
        },
      ]),
    ) as T;
  const { kind, docs, blobs, kv, ...others } = storage;
  return {
    kind,
    docs: (name) => guard(`${name}.`, docs(name)),
    blobs: guard('blobs.', blobs),
    kv: guard('kv.', kv),
    ...guard('', others),
  };
}

/** A browser that has lost a document: reading it fails, and so does every list it is in, until it is written again. */
export function loseDocument(storage: ZeroStorage, store: 'packs' | 'previousPacks', id: string): ZeroStorage {
  let isLost = true;
  const isThisOne = (doc: { id: string }) => doc.id === id;
  return guardStorage(storage, (call, [first]) => {
    if (call === `${store}.putMany` && (first as { id: string }[]).some(isThisOne)) isLost = false;
    if (call === 'atomic' && (first as WriteOp[]).some((op) => 'put' in op && op.store === store && isThisOne(op.put))) isLost = false;
    if (isLost && (call === `${store}.getAll` || (call === `${store}.get` && first === id))) throw new Error('Failed to read large IndexedDB value');
  });
}

const forever = new Promise<never>(() => {});

export interface TestDevice {
  /** What survives a restart. */
  storage: ZeroStorage;
  /** Starts the app. Whatever ran before is gone, as if the power had been cut. */
  start(changes?: Partial<ContentManagerOptions>): ContentManager;
  /** Starts the app and gets as far as the first screen. */
  open(changes?: Partial<ContentManagerOptions>): Promise<ContentManager>;
}

export function createDevice(server: TestServer, options: Partial<ContentManagerOptions> = {}): TestDevice {
  const storage = createMemoryStorage();
  let time = Date.parse(NOW);
  let starts = 0;
  const device: TestDevice = {
    storage,
    start(changes = {}) {
      const mine = ++starts;
      return createContentManager({
        client: server.client(),
        trustedKeys: server.trustedKeys,
        appVersion: '1.0.0',
        engineVersions: { memory: '1.0.0' },
        starter: null,
        now: () => new Date((time += 1000)).toISOString(),
        ...options,
        ...changes,
        storage: guardStorage(changes.storage ?? storage, () => (mine === starts ? undefined : forever)),
      });
    },
    async open(changes) {
      const app = device.start(changes);
      await app.load();
      await app.confirmHealthy();
      return app;
    },
  };
  return device;
}

/** The pictures in use, by pack. Throws when the file of one of them is not there. */
export async function visiblePictures(app: ContentManager): Promise<Record<string, string[]>> {
  const shown: Record<string, string[]> = {};
  for (const { id, manifest } of app.getState().installed) {
    for (const file of manifest.files) {
      const stored = await app.readFile(file.hash);
      if (!stored || (await sha256(stored.bytes)) !== file.hash) throw new Error(`"${id}" has lost the picture "${picturesIn([file.hash])[0]}"`);
    }
    shown[id] = picturesIn(manifest.files.map(({ hash }) => hash)).sort();
  }
  return shown;
}

/** The pictures that take up space on the device. */
export async function storedPictures({ blobs }: ZeroStorage): Promise<string[]> {
  return picturesIn((await blobs.list()).map(({ hash }) => hash)).sort();
}
