import { FILE_ERROR_MESSAGES, freezeActivity, Zero1FileError, type Resource, type Zero1File } from '@zero1/core';
import { bytesOf, createTestServer, picture, resource, starterOf } from '@zero1/core/content/test-kit.ts';
import { svg } from '@zero1/core/file/fixtures.ts';
import { sha256 } from '@zero1/core/util/hash.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { farm, game } from '../test-kit.ts';
import { readForeignFile, writeActivities, writePack } from './index.ts';

type Listener = (event: { data?: unknown; preventDefault(): void }) => void;

/** The real script of the worker. What it says ends up in `hear`. */
const script: Listener[] = [];
let hear: (answer: unknown, transfer: Transferable[]) => void = () => {};
vi.stubGlobal('self', {
  addEventListener: (_: 'message', listener: Listener) => script.push(listener),
  postMessage: (answer: unknown, options: { transfer?: Transferable[] } = {}) => hear(answer, options.transfer ?? []),
});
await import('./worker.ts');

/** How many files in an answer still have their memory. The others were handed over. */
function countCopied(answer: unknown): number {
  const { result } = (answer ?? {}) as { result?: { bytes?: Uint8Array; files?: Map<string, { bytes: Uint8Array }> } };
  const contents = [result?.bytes, ...[...(result?.files?.values() ?? [])].map(({ bytes }) => bytes)];
  return contents.filter((bytes) => bytes && bytes.length > 0).length;
}

/** Gives this place a worker like that of a browser, where every message is copied, and tells what became of it. */
function hireWorker(behaviour: 'works' | 'cannot be loaded' | 'breaks down' | 'gets something else' = 'works') {
  const seen = { hired: 0, dismissed: 0, copied: 0 };
  vi.stubGlobal('Worker', class {
    listeners: Record<string, Listener> = {};
    constructor(address: URL, options: WorkerOptions) {
      expect([address.pathname.split('/').pop(), options.type]).toEqual(['worker.ts', 'module']);
      seen.hired += 1;
      if (behaviour === 'cannot be loaded') queueMicrotask(() => this.listeners.error({ preventDefault() {} }));
    }
    addEventListener(kind: string, listener: Listener) {
      this.listeners[kind] = listener;
    }
    postMessage(request: unknown) {
      const copy = structuredClone(request);
      if (behaviour === 'cannot be loaded') return;
      hear = (answer, transfer) => {
        const data = structuredClone(answer, { transfer });
        seen.copied += countCopied(answer);
        this.listeners.message({ data, preventDefault() {} });
      };
      const data = { works: copy, 'breaks down': { job: 'nothing' }, 'gets something else': { job: 'read', input: { bytes: new Uint8Array(0), trustedKeys: {} } } }[behaviour];
      script[0]({ data, preventDefault() {} });
    }
    terminate() {
      seen.dismissed += 1;
    }
  });
  return seen;
}
afterEach(() => vi.stubGlobal('Worker', undefined));

/** A lesson with two games, of which this app knows only one, and a picture with something dangerous in it. */
async function lesson() {
  const [cow, pig] = await Promise.all([picture('cow'), picture('pig')]);
  const drawing = svg('<script>alert(1)</script><circle r="5"/>');
  const drawn = { hash: await sha256(drawing), mime: 'image/svg+xml' as const, bytes: drawing.length };
  const pictures: Record<string, Resource> = { cow: resource('cow', { image: cow }), pig: resource('pig', { image: pig }), sun: resource('sun', { image: drawn }) };
  const known = freezeActivity(game('known', ['cow', 'pig', 'sun']), { resource: (id) => pictures[id] }, ENGINES);
  const unknown = { ...known, id: 'unknown', title: { en: 'From the future' }, engine: { id: 'hologram', version: '9.0.0' } };
  const files = new Map([[cow.hash, { bytes: bytesOf(cow) }], [pig.hash, { bytes: bytesOf(pig) }], [drawn.hash, { bytes: drawing }]]);
  return { activities: [known, unknown], appVersion: '1.0.0', now: '2026-05-20T10:00:00.000Z', files, packs: new Map([['pig 1', { id: 'farm', version: 3 }]]) };
}
async function farmPack() {
  const server = await createTestServer();
  const { summary, manifest } = starterOf(await server.publish([await farm()]));
  const files = new Map(manifest.files.map((file) => [file.hash, { bytes: bytesOf(file) }]));
  return { pack: { summary, manifestBytes: server.files.get(`files/${summary.manifest.hash}`)!, files }, trustedKeys: server.trustedKeys, manifest };
}
type ActivityFile = Extract<Zero1File, { format: 'zero1.activity' }>;

describe('a worker', () => {
  it('writes and reads activities like the app itself would', async () => {
    const options = { trustedKeys: {}, engines: ENGINES };
    const written = await writeActivities(await lesson());
    const direct = (await readForeignFile(written.bytes, options)) as ActivityFile;
    expect(direct).toMatchObject({ format: 'zero1.activity', activities: [{ id: 'known' }, { id: 'unknown' }] });
    expect(direct.manifest.resources.map(({ id, pack }) => [id, pack])).toEqual([['cow', null], ['pig', { id: 'farm', version: 3 }], ['sun', null]]);
    expect(direct.files.size).toBe(3);
    expect(direct.warnings.map(({ code, subject }) => [code, subject.en])).toEqual([['picture-cleaned', 'sun'], ['activity-unreadable', 'From the future']]);

    const worker = hireWorker();
    expect(await writeActivities(await lesson())).toEqual(written);
    expect(await readForeignFile(written.bytes, options)).toEqual(direct);
    // Whoever has the file can go on using it.
    expect(await readForeignFile(written.bytes, options)).toEqual(direct);
    // The pictures in the answers were handed over and not copied.
    expect(worker).toEqual({ hired: 3, dismissed: 3, copied: 0 });
  });

  it('writes and reads packs, which stay as trustworthy as they were', async () => {
    const { pack, trustedKeys, manifest } = await farmPack();
    const worker = hireWorker();
    const { bytes, fileName } = await writePack({ ...pack, lang: 'en' });
    expect(fileName).toMatch(/\.zero1pack$/);
    const file = (await readForeignFile(bytes, { trustedKeys, engines: ENGINES })) as Extract<Zero1File, { format: 'zero1.pack' }>;
    expect(file).toMatchObject({ format: 'zero1.pack', trusted: true, summary: pack.summary, manifest });
    expect(await sha256(file.manifestBytes)).toBe(pack.summary.manifest.hash);
    expect(await readForeignFile(bytes, { trustedKeys: {}, engines: ENGINES })).toMatchObject({ trusted: false });
    expect(worker.copied).toBe(0);
  });

  it.each(['works', 'cannot be loaded', 'breaks down'] as const)('or the app says what is wrong with a file, when the worker %s', async (behaviour) => {
    const worker = hireWorker(behaviour);
    const refused = await readForeignFile(new Uint8Array([1, 2, 3, 4, 5]), { trustedKeys: {}, engines: ENGINES }).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(Zero1FileError);
    expect(refused).toMatchObject({ code: 'not-a-zero1-file', friendly: FILE_ERROR_MESSAGES['not-a-zero1-file'], message: 'Not a ZIP file' });
    expect(worker).toMatchObject({ hired: 1, dismissed: 1 });
  });

  it('has the last word on a file, so that nobody checks a bad one twice', async () => {
    const { bytes } = await writeActivities(await lesson());
    hireWorker('gets something else');
    await expect(readForeignFile(bytes, { trustedKeys: {}, engines: ENGINES })).rejects.toMatchObject({ code: 'empty' });
  });

  it('is not needed: where it cannot be loaded, breaks down or is forbidden, the app does the work itself', async () => {
    const input = await lesson();
    for (const behaviour of ['cannot be loaded', 'breaks down'] as const) {
      const worker = hireWorker(behaviour);
      const { bytes } = await writeActivities(input);
      expect((await readForeignFile(bytes, { trustedKeys: {}, engines: ENGINES })).files.size).toBe(3);
      expect(worker).toMatchObject({ hired: 2, dismissed: 2 });
    }
    vi.stubGlobal('Worker', class {
      constructor() {
        throw new DOMException('Not allowed here', 'SecurityError');
      }
    });
    const { bytes } = await writeActivities(input);
    expect((await readForeignFile(bytes, { trustedKeys: {}, engines: ENGINES })).files.size).toBe(3);
  });

  it('that finds a mistake of ours reports it as it is', async () => {
    const { pack } = await farmPack();
    hireWorker();
    await expect(writePack({ ...pack, files: new Map() })).rejects.toThrow('is missing or damaged');
  });
});
