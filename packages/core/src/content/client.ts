import { z } from 'zod';
import {
  contentPaths,
  zChannel,
  zPackSummary,
  zReleaseManifest,
  type Channel,
  type FileRef,
  type PackManifest,
  type PackSummary,
  type ReleaseManifest,
} from '../schema/index.ts';
import type { StoredBlob } from '../storage/types.ts';
import { sha256, toBytes, type Bytes } from '../util/hash.ts';
import { readDocument, readPackManifest } from './documents.ts';
import { ContentError } from './errors.ts';

export interface ContentClientOptions {
  /** Address of the folder with `channels` and `files`. */
  baseUrl: string;
  fetch?: typeof fetch;
  /** A request is given up when nothing has arrived for this long. Slow is fine, silent is not. */
  timeoutMs?: number;
  /** Pauses before the second, third, ... try. */
  retryDelaysMs?: number[];
}

export interface RequestOptions {
  signal?: AbortSignal;
  /** Bytes received so far. Starts again at 0 when a download has to be repeated. */
  onProgress?: (bytes: number) => void;
}

/** A pack manifest together with its original bytes, which are the ones that were signed. */
export interface PublishedManifest {
  manifest: PackManifest;
  bytes: Bytes;
}

/**
 * Downloads content. Every rejection is a ContentError, and everything that has a
 * hash is checked against it. Checking the signature of a channel is up to the
 * caller, who knows the trusted keys.
 */
export interface ContentClient {
  getChannel(name?: string, options?: RequestOptions): Promise<Channel>;
  getRelease(channel: Pick<Channel, 'manifest'>, options?: RequestOptions): Promise<ReleaseManifest>;
  getPack(summary: Pick<PackSummary, 'id' | 'version' | 'manifest'>, options?: RequestOptions): Promise<PublishedManifest>;
  getFile(file: Pick<FileRef, 'hash' | 'mime' | 'bytes'>, options?: RequestOptions): Promise<StoredBlob>;
}

/** Far more than a channel ever needs. Keeps a wrong address from filling the memory. */
const MAX_CHANNEL_BYTES = 65_536;

interface Wanted {
  /** Below the base address. */
  path: string;
  /** More bytes than this are never read. */
  limit: number;
  cache: RequestCache;
  /** Throws when these are not the bytes we asked for. */
  verify(bytes: Bytes): void | Promise<void>;
}

/** Leaves the packs unread, so that each one can be judged on its own. */
const zReleaseEnvelope = zReleaseManifest.extend({ packs: z.array(z.unknown()) });

/** No connection, silence, or a server in trouble. Trying again in a moment may help. */
class TemporaryError extends ContentError {}

export function createContentClient(options: ContentClientOptions): ContentClient {
  const { timeoutMs = 20_000, retryDelaysMs = [500, 1_500, 4_500] } = options;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  // Browsers refuse a fetch that is called as a method of anything but the window.
  const request: typeof fetch = options.fetch ?? ((input, init) => fetch(input, init));

  /** One request, from the first byte to the last. */
  async function loadOnce({ path, limit, cache }: Wanted, { signal, onProgress }: RequestOptions): Promise<Bytes> {
    const url = `${baseUrl}/${path}`;
    const controller = new AbortController();
    const stop = () => controller.abort();
    let timer = setTimeout(stop, timeoutMs);
    const heardSomething = () => {
      clearTimeout(timer);
      timer = setTimeout(stop, timeoutMs);
    };
    // Not every platform ends a request when it is told to, so nobody waits for that.
    const stopped = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(new Error('The request was stopped')), { once: true });
    });
    stopped.catch(() => {});
    signal?.addEventListener('abort', stop, { once: true });
    try {
      // Nothing about the device or the person using it is sent along.
      const init: RequestInit = { cache, credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal };
      const response = await Promise.race([request(url, init), stopped]);
      if (!response.ok) throw statusError(response.status, url);
      const reader = response.body?.getReader();
      if (!reader) return toBytes(await Promise.race([response.arrayBuffer(), stopped]));
      const chunks: Uint8Array[] = [];
      let received = 0;
      for (;;) {
        heardSomething();
        const { done, value } = await Promise.race([reader.read(), stopped]);
        if (done) return join(chunks, received);
        chunks.push(value);
        received += value.byteLength;
        if (received > limit) throw new ContentError('damaged', `${url} is larger than it should be`);
        onProgress?.(received);
      }
    } catch (error) {
      if (signal?.aborted) throw cancelled(url);
      if (error instanceof ContentError) throw error;
      throw new TemporaryError('offline', `${url} cannot be reached`, error);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
      // After an error this ends a transfer that would otherwise go on.
      stop();
    }
  }

  /** Repeats a request for as long as there is hope. */
  async function load(wanted: Wanted, requestOptions: RequestOptions = {}): Promise<Bytes> {
    const { signal } = requestOptions;
    let { cache } = wanted;
    for (let attempt = 0; ; attempt++) {
      if (signal?.aborted) throw cancelled(wanted.path);
      try {
        const bytes = await loadOnce({ ...wanted, cache }, requestOptions);
        await wanted.verify(bytes);
        return bytes;
      } catch (error) {
        if (error instanceof TemporaryError && attempt < retryDelaysMs.length) {
          await sleep(retryDelaysMs[attempt], signal);
        } else if (error instanceof ContentError && error.code === 'damaged' && cache === 'default') {
          // The damage may be in a cache on the way. Ask the server itself, once.
          cache = 'reload';
        } else {
          throw error;
        }
      }
    }
  }

  const loadFile = ({ hash, bytes: size }: { hash: string; bytes: number }, requestOptions?: RequestOptions) =>
    load(
      {
        path: contentPaths.file(hash),
        limit: size,
        // Files never change, so any copy will do.
        cache: 'default',
        async verify(bytes) {
          if (bytes.byteLength !== size || (await sha256(bytes)) !== hash) throw new ContentError('damaged', `The file ${hash} arrived damaged`);
        },
      },
      requestOptions,
    );

  return {
    async getChannel(name = 'stable', requestOptions) {
      const wanted: Wanted = { path: contentPaths.channel(name), limit: MAX_CHANNEL_BYTES, cache: 'no-store', verify: assertJson };
      const channel = readDocument(zChannel, await load(wanted, requestOptions), 'channel', 'incompatible');
      // The name is signed as well. Otherwise a preview could be passed off as the real thing.
      if (channel.channel !== name) throw new ContentError('untrusted', `Asked for the channel "${name}" and got "${channel.channel}"`);
      return channel;
    },
    async getRelease({ manifest }, requestOptions) {
      const release = readDocument(zReleaseEnvelope, await loadFile(manifest, requestOptions), 'release', 'incompatible');
      // Installed apps can be years old. A pack described in a way they do not know must
      // not keep them from all the others.
      return { ...release, packs: release.packs.flatMap((pack) => zPackSummary.safeParse(pack).data ?? []) };
    },
    async getPack(summary, requestOptions) {
      const bytes = await loadFile(summary.manifest, requestOptions);
      return { manifest: readPackManifest(bytes, summary), bytes };
    },
    async getFile(file, requestOptions) {
      return { bytes: await loadFile(file, requestOptions), mime: file.mime };
    },
  };
}

/** The channel has no hash. But if it is not even JSON, somebody else has answered, such as the login page of a Wi-Fi network. */
function assertJson(bytes: Bytes): void {
  try {
    JSON.parse(new TextDecoder().decode(bytes));
  } catch (cause) {
    throw new TemporaryError('offline', 'Somebody else answers instead of the content server', cause);
  }
}

const cancelled = (what: string) => new ContentError('cancelled', `The download of ${what} was stopped`);

function statusError(status: number, url: string): ContentError {
  const message = `${url} answered with status ${status}`;
  if (status >= 500) return new TemporaryError('offline', message);
  // "Too slow" and "too many requests". It is there, but asking again at once would make it worse.
  if (status === 408 || status === 429) return new ContentError('offline', message);
  return new ContentError('not-found', message);
}

function join(chunks: Uint8Array[], length: number): Bytes {
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return bytes;
}

/** Waits, but no longer than until `signal` is aborted. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const wake = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', wake);
      resolve();
    };
    const timer = setTimeout(wake, ms);
    signal?.addEventListener('abort', wake, { once: true });
  });
}
