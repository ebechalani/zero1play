/* Computers with the app on them, and the internet between them. Used by tests only. */
import { createSilentEngine } from '@zero1/audio';
import {
  contentPaths,
  createMemoryStorage,
  StorageFullError,
  toBytes,
  zCatalog,
  type Activity,
  type BuiltRelease,
  type Catalog,
  type PackDraft,
  type PlayResult,
  type SessionSnapshot,
  type WriteOp,
  type ZeroStorage,
} from '@zero1/core';
import { activity, bytesOf, core, createTestServer, guardStorage, starterOf, type TestServer } from '@zero1/core/content/test-kit.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { vi } from 'vitest';
import { createApp, type AppOptions, type Zero1App } from './app.ts';
import { createSignal, type AppUpdate, type Platform, type WritableSignal } from './platform/index.ts';
import { starterFileName } from './starter.ts';

export const ANIMALS = ['cow', 'pig', 'hen', 'duck', 'cat', 'dog'];

/** A memory game with these pictures. */
export const game = (id: string, items: string[] = ANIMALS, changes: Partial<Activity> = {}): Activity => activity(id, items, { config: { items }, ...changes });

const reward = (id: string, rule: object) => ({ id, type: 'badge', name: { en: id }, description: {}, rule });
/** Something to win for everything that a child can do. */
export const CATALOG: Catalog = zCatalog.parse({
  rewards: [
    reward('first-game', { kind: 'activities', count: 1 }),
    reward('three-games', { kind: 'activities', count: 3 }),
    reward('explorer', { kind: 'surprises', count: 2 }),
    reward('hero', { kind: 'mission', missionId: 'rocket' }),
  ],
});

/** The collection that every installation has. */
export const farm = (pictures: string[] = ANIMALS, changes: Partial<PackDraft> = {}): Promise<PackDraft> =>
  core(pictures, { activities: ['farm', 'barn', 'pond'].map((id) => game(id)), catalog: CATALOG, ...changes });

type Gate = (call: string, args: unknown[]) => void | Promise<void>;

/** A device without any room left: whatever would add something fails. */
export const noRoom: Gate = (call, [first]) => {
  const adds = call === 'atomic' ? (first as WriteOp[]).some((op) => 'put' in op || ('kv' in op && op.value !== undefined)) : /\.(put|putMany|set)$/.test(call);
  if (adds) throw new StorageFullError();
};

export interface Computer {
  /** What survives a restart. */
  storage: ZeroStorage;
  /** Sees every call to the storage first. It may throw, or let the call wait. */
  gate: Gate | null;
  online: WritableSignal<boolean>;
  /** The app is open in another window as well, which uses the same storage. */
  isShared: boolean;
  /** Asks whether there is a newer version of the app itself. */
  lookForApp: () => Promise<void>;
  /** The release that the app was shipped with, or null for none. Another one is there after the app itself was updated. */
  starter: BuiltRelease | null;
  /** Starts the app. Whatever ran before is gone, as if the power had been cut. */
  start(options?: Partial<AppOptions>): Promise<Zero1App>;
}

export interface ComputerOptions extends Partial<AppOptions>, Partial<Pick<Computer, 'starter'>> {
  /** An installed app asks before it changes content, a website does not. */
  installed?: boolean;
  /** The app was shipped with every pack of its release, not only with the core collection. */
  allInside?: boolean;
}

export interface World {
  server: TestServer;
  computer(options?: ComputerOptions): Computer;
}

const forever = new Promise<never>(() => {});
/** Everybody who answers requests, in every world of a test. */
const hosts = new Map<string, (path: string, init?: RequestInit) => Promise<Response>>();
const json = (value: unknown) => toBytes(new TextEncoder().encode(JSON.stringify(value)));

/** What a build puts into the folder `starter` of the app. */
function starterFolder(server: TestServer, built: BuiltRelease, allInside: boolean): Map<string, Uint8Array<ArrayBuffer>> {
  const { release, summary } = starterOf(built);
  const inside = allInside ? release.packs : [summary];
  const files = built.manifests.filter(({ id }) => inside.some((pack) => pack.id === id)).flatMap((manifest) => manifest.files);
  return new Map([
    ['index.json', json({ release, summary, ...(allInside && { packs: inside.filter((pack) => pack !== summary) }) })],
    ...inside.map(({ manifest: { hash } }) => [`files/${starterFileName({ hash, mime: 'application/json' })}`, server.files.get(contentPaths.file(hash))!] as const),
    ...files.map((file) => [`files/${starterFileName(file)}`, bytesOf(file)] as const),
  ]);
}

function createPlatform({ online, lookForApp }: Computer, installed: boolean, openStorage: Platform['openStorage']): Platform {
  return {
    kind: installed ? 'desktop' : 'web',
    installed,
    openStorage,
    saveFile: async () => 'cancelled',
    pickFiles: async () => [],
    onFilesOpened: () => () => {},
    fullscreen: { ...createSignal(false), supported: false, set: async () => {} },
    online,
    offlineReady: createSignal(true),
    appInstall: createSignal(null),
    appUpdate: { ...createSignal<AppUpdate | null>(null), supported: true, check: lookForApp },
  };
}

/** A content server with a first release, which is also what new computers come with. Replaces `fetch`. */
export async function createWorld(packs?: PackDraft[]): Promise<World> {
  const server = await createTestServer();
  const shipped = await server.publish(packs ?? [await farm()]);
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { host, pathname } = new URL(String(input));
    const answer = hosts.get(host);
    if (!answer) throw new TypeError(`Nobody is at ${host}`);
    return answer(pathname.slice(1), init);
  });

  return {
    server,
    computer({ installed = false, allInside = false, starter = shipped, ...usual } = {}) {
      const address = `pc-${hosts.size + 1}.test`;
      hosts.set(address, async (path, init) => {
        const [place, ...rest] = path.split('/');
        const name = rest.join('/');
        if (place === 'starter') {
          const file = computer.starter && starterFolder(server, computer.starter, allInside).get(name);
          return file ? new Response(file) : new Response('Not found', { status: 404 });
        }
        if (!computer.online.now()) throw new TypeError('Failed to fetch');
        return server.fetch(`https://content.test/${name}`, init);
      });

      let starts = 0;
      const computer: Computer = {
        storage: createMemoryStorage(),
        gate: null,
        online: createSignal(true),
        isShared: false,
        lookForApp: async () => {},
        starter,
        start(options) {
          const mine = ++starts;
          const storage = guardStorage(computer.storage, (call, args) => (mine === starts ? computer.gate?.(call, args) : forever));
          return createApp({
            platform: createPlatform(computer, installed, async () => ({ storage, durable: true, isShared: async () => computer.isShared })),
            appVersion: '1.0.0',
            engines: ENGINES,
            contentUrl: `https://${address}/content/`,
            trustedKeys: server.trustedKeys,
            starterUrl: `https://${address}/starter/`,
            audio: createSilentEngine(),
            ...usual,
            ...options,
          });
        },
      };
      return computer;
    },
  };
}

let plays = 0;
/** Every play starts at a moment of its own. */
const startOfPlay = () => new Date(Date.now() + plays++).toISOString();

/** What the player reports at the end of a game. Without changes it went perfectly. */
export const result = (of: Activity, changes: Partial<PlayResult> = {}): PlayResult => ({
  activity: of,
  difficulty: 1,
  startedAt: startOfPlay(),
  durationMs: 60_000,
  completed: true,
  rounds: 2,
  firstTry: 6,
  questions: 6,
  mistakes: 0,
  hints: 0,
  missed: [],
  ...changes,
});

/** What the player reports after every round. */
export const halfway = (of: Activity, changes: Partial<SessionSnapshot> = {}): SessionSnapshot => ({
  activityId: of.id,
  activityVersion: of.version,
  seed: 7,
  difficulty: 1,
  roundIndex: 1,
  startedAt: startOfPlay(),
  elapsedMs: 30_000,
  firstTry: 3,
  questions: 3,
  mistakes: 0,
  hints: 0,
  missed: [],
  ...changes,
});

export const AVATAR = { id: 'fox', color: 'blue', accessory: null };
