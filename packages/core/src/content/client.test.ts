import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { contentPaths, type FileRef } from '../schema/index.ts';
import { sha256 } from '../util/hash.ts';
import type { BuiltRelease } from './builder.ts';
import { createContentClient } from './client.ts';
import { stableBytes } from './stable-json.ts';
import { bytesOf, core, createTestServer, pack, picture, type TestServer } from './test-kit.ts';

let server: TestServer;
let built: BuiltRelease;
let cow: FileRef;
let cowPath: string;

beforeAll(async () => {
  cow = await picture('cow', 5000);
  cowPath = contentPaths.file(cow.hash);
});
beforeEach(async () => {
  server = await createTestServer();
  built = await server.publish([await core(['hen']), await pack('farm', ['pig'])]);
  server.files.set(cowPath, bytesOf(cow));
  server.requests = [];
});
afterEach(() => void vi.useRealTimers());

const status = (code: number) => () => new Response('', { status: code });
const never = () => new Promise<Response>(() => {});

/** An answer that arrives piece by piece. */
function answerWith(pieces: Uint8Array[] | AsyncGenerator<Uint8Array>): Response {
  const source = (async function* () {
    yield* pieces;
  })();
  const pull = async (controller: ReadableStreamDefaultController) => {
    const { done, value } = await source.next();
    if (done) controller.close();
    else controller.enqueue(value);
  };
  return new Response(new ReadableStream({ pull }));
}

describe('reading content', () => {
  it('follows the chain from the channel to a file', async () => {
    const client = server.client();
    const channel = await client.getChannel();
    expect(channel).toEqual(built.channel);
    const release = await client.getRelease(channel);
    expect(release).toEqual(built.release);
    const { manifest, bytes } = await client.getPack(release.packs[1]);
    expect(manifest).toEqual(built.manifests[1]);
    expect(bytes).toEqual(server.files.get(contentPaths.file(release.packs[1].manifest.hash)));
    const [file] = manifest.files;
    expect(await client.getFile(file)).toEqual({ bytes: bytesOf(file), mime: 'image/webp' });
  });

  it('never takes the channel from a cache, and tells nobody who is asking', async () => {
    const calls: [string, RequestInit][] = [];
    const client = createContentClient({
      baseUrl: 'https://content.test',
      fetch: async (input, init) => {
        calls.push([String(input), init!]);
        return server.fetch(input, init);
      },
    });
    await client.getFile(cow);
    await client.getChannel();
    expect(calls.map(([url, { cache }]) => [url, cache])).toEqual([
      [`https://content.test/${cowPath}`, 'default'],
      ['https://content.test/channels/stable.json', 'no-store'],
    ]);
    for (const [, init] of calls) expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
  });

  it('reads another channel when it is asked to', async () => {
    const preview = await server.publish([await core(['hen'])], { channel: 'preview-1' });
    expect(await server.client().getChannel('preview-1')).toEqual(preview.channel);
  });

  it('reports the progress of a download', async () => {
    const bytes = bytesOf(cow);
    server.trouble = () => answerWith([bytes.slice(0, 1000), bytes.slice(1000, 4000), bytes.slice(4000)]);
    const seen: number[] = [];
    await server.client().getFile(cow, { onProgress: (received) => seen.push(received) });
    expect(seen).toEqual([1000, 4000, 5000]);
  });

  it('also works where answers cannot be read piece by piece', async () => {
    const answer = { ok: true, body: null, arrayBuffer: async () => bytesOf(cow).buffer } as unknown as Response;
    server.trouble = () => answer;
    expect((await server.client().getFile(cow)).bytes).toEqual(bytesOf(cow));
  });
});

describe('when the connection is bad', () => {
  it('tries again with growing pauses, then gives up', async () => {
    vi.useFakeTimers();
    server.trouble = () => Promise.reject(new TypeError('Failed to fetch'));
    const times: number[] = [];
    const start = Date.now();
    const client = createContentClient({
      baseUrl: 'https://content.test',
      fetch: (input, init) => {
        times.push(Date.now() - start);
        return server.fetch(input, init);
      },
    });
    const result = expect(client.getFile(cow)).rejects.toMatchObject({ name: 'ContentError', code: 'offline' });
    await vi.runAllTimersAsync();
    await result;
    expect(times).toEqual([0, 500, 2000, 6500]);
  });

  it('succeeds as soon as the server is back', async () => {
    let failures = 2;
    server.trouble = () => (failures-- > 0 ? new Response('', { status: 503 }) : undefined);
    await expect(server.client().getFile(cow)).resolves.toBeDefined();
    expect(server.requests).toHaveLength(3);
  });

  it('tries again when a transfer breaks off, and counts from the beginning', async () => {
    let first = true;
    server.trouble = () => {
      if (!first) return undefined;
      first = false;
      const broken = async function* () {
        yield bytesOf(cow).slice(0, 2000);
        throw new TypeError('network error');
      };
      return answerWith(broken());
    };
    const seen: number[] = [];
    await server.client().getFile(cow, { onProgress: (bytes) => seen.push(bytes) });
    expect(seen).toEqual([2000, 5000]);
  });

  it('gives up on a server that says nothing, but not on a slow one', async () => {
    vi.useFakeTimers();
    server.trouble = never;
    const silent = expect(server.client({ timeoutMs: 1000, retryDelaysMs: [] }).getFile(cow)).rejects.toMatchObject({ code: 'offline' });
    await vi.advanceTimersByTimeAsync(1000);
    await silent;

    const slowly = async function* () {
      for (let at = 0; at < 5000; at += 500) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        yield bytesOf(cow).slice(at, at + 500);
      }
    };
    server.trouble = () => answerWith(slowly());
    const slow = expect(server.client({ timeoutMs: 1000, retryDelaysMs: [] }).getFile(cow)).resolves.toBeDefined();
    await vi.advanceTimersByTimeAsync(10_000);
    await slow;
  });

  it('also gives up when the server falls silent in the middle', async () => {
    vi.useFakeTimers();
    const half = new ReadableStream({ start: (controller) => controller.enqueue(bytesOf(cow).slice(0, 2500)) });
    server.trouble = () => new Response(half);
    const result = expect(server.client({ timeoutMs: 1000, retryDelaysMs: [] }).getFile(cow)).rejects.toMatchObject({ code: 'offline' });
    await vi.advanceTimersByTimeAsync(1000);
    await result;
  });

  it.each([400, 401, 403, 404, 410])('does not ask again after status %i', async (code) => {
    server.trouble = status(code);
    await expect(server.client().getFile(cow)).rejects.toMatchObject({ code: 'not-found' });
    expect(server.requests).toHaveLength(1);
  });

  it.each([408, 429])('leaves a busy server alone after status %i', async (code) => {
    server.trouble = status(code);
    await expect(server.client().getFile(cow)).rejects.toMatchObject({ code: 'offline' });
    expect(server.requests).toHaveLength(1);
  });

  it('is offline behind the login page of a Wi-Fi network', async () => {
    server.trouble = () => new Response('<!doctype html><title>Welcome</title>');
    await expect(server.client().getChannel()).rejects.toMatchObject({ code: 'offline' });
  });
});

describe('stopping', () => {
  it('ends a download at once, even when the platform does not', async () => {
    server.trouble = never;
    const controller = new AbortController();
    const result = expect(server.client().getFile(cow, { signal: controller.signal })).rejects.toMatchObject({ code: 'cancelled' });
    controller.abort();
    await result;
  });

  it('passes the wish on to the platform, so no bytes are wasted', async () => {
    let passedOn: AbortSignal | undefined;
    server.trouble = (_, signal) => {
      passedOn = signal;
      return never();
    };
    const controller = new AbortController();
    const result = expect(server.client().getFile(cow, { signal: controller.signal })).rejects.toMatchObject({ code: 'cancelled' });
    controller.abort();
    await result;
    expect(passedOn?.aborted).toBe(true);
  });

  it('also works during the pause before the next try, and before the first one', async () => {
    server.trouble = status(500);
    const controller = new AbortController();
    const result = expect(server.client({ retryDelaysMs: [60_000] }).getFile(cow, { signal: controller.signal })).rejects.toMatchObject({ code: 'cancelled' });
    await vi.waitFor(() => expect(server.requests).toHaveLength(1));
    controller.abort();
    await result;
    await expect(server.client().getFile(cow, { signal: controller.signal })).rejects.toMatchObject({ code: 'cancelled' });
    expect(server.requests).toHaveLength(1);
  });
});

describe('when the bytes are wrong', () => {
  const damage = (bytes: Uint8Array) => bytes.map((byte, index) => (index === 7 ? byte ^ 1 : byte));

  it('asks the server itself once more, in case a cache was damaged', async () => {
    const caches: (RequestCache | undefined)[] = [];
    const client = createContentClient({
      baseUrl: 'https://content.test',
      fetch: async (input, init) => {
        caches.push(init?.cache);
        return init?.cache === 'reload' ? server.fetch(input, init) : new Response(damage(bytesOf(cow)));
      },
    });
    expect((await client.getFile(cow)).bytes).toEqual(bytesOf(cow));
    expect(caches).toEqual(['default', 'reload']);
  });

  it('refuses a file, a release and a manifest with one wrong bit', async () => {
    for (const [path, bytes] of server.files) if (path.startsWith('files/')) server.files.set(path, damage(bytes));
    const client = server.client();
    await expect(client.getFile(cow)).rejects.toMatchObject({ code: 'damaged' });
    expect(server.requests).toHaveLength(2);
    await expect(client.getRelease(built.channel)).rejects.toMatchObject({ code: 'damaged' });
    await expect(client.getPack(built.release.packs[1])).rejects.toMatchObject({ code: 'damaged' });
  });

  it('stops reading an answer that never ends', async () => {
    let sent = 0;
    const endless = async function* () {
      for (;;) {
        sent += 1000;
        yield new Uint8Array(1000);
      }
    };
    server.trouble = () => answerWith(endless());
    await expect(server.client().getFile(cow)).rejects.toMatchObject({ code: 'damaged' });
    expect(sent).toBeLessThan(20_000);
  });

  it('refuses a file of another size than announced, which would count as missing for ever', async () => {
    await expect(server.client().getFile({ ...cow, bytes: 6000 })).rejects.toMatchObject({ code: 'damaged' });
  });
});

describe('when the content is not what it says', () => {
  it('refuses one channel in place of another', async () => {
    server.files.set('channels/preview-1.json', server.files.get('channels/stable.json')!);
    await expect(server.client().getChannel('preview-1')).rejects.toMatchObject({ code: 'untrusted' });
  });

  it('refuses one pack in place of another', async () => {
    const [hen, farm] = built.release.packs;
    await expect(server.client().getPack({ ...farm, manifest: hen.manifest })).rejects.toMatchObject({ code: 'untrusted' });
    await expect(server.client().getPack({ ...farm, version: 2 })).rejects.toMatchObject({ code: 'untrusted' });
  });

  it('needs a newer app for a channel in a new form', async () => {
    server.trouble = () => Response.json({ ...built.channel, schema: 2 });
    await expect(server.client().getChannel()).rejects.toMatchObject({ code: 'incompatible' });
  });

  it('shows the packs it can read when a release also has others', async () => {
    const [hen, farm] = built.release.packs;
    const bytes = stableBytes({ ...built.release, packs: [hen, { ...farm, type: 'hologram' }], extra: true });
    const hash = await sha256(bytes);
    server.files.set(contentPaths.file(hash), bytes);
    const { packs } = await server.client().getRelease({ manifest: { hash, bytes: bytes.byteLength } });
    expect(packs).toEqual([hen]);
  });
});
