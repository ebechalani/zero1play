import type { FileRef } from '../schema/index.ts';
import type { BlobStore } from '../storage/types.ts';
import type { ContentClient } from './client.ts';

const AT_ONCE = 4;

/** Works through a list, a few items at a time. After a failure it starts nothing new, and rejects when everything has come to rest. */
export async function inParallel<T>(items: readonly T[], work: (item: T) => Promise<void>): Promise<void> {
  const waiting = [...items];
  const failures: unknown[] = [];
  const worker = async () => {
    while (waiting.length > 0 && failures.length === 0) {
      try {
        await work(waiting.shift()!);
      } catch (error) {
        failures.push(error);
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  if (failures.length > 0) throw failures[0];
}

export interface DownloadOptions {
  files: FileRef[];
  client: ContentClient;
  blobs: BlobStore;
  signal: AbortSignal;
  /** Called often, with what has arrived so far. */
  onProgress(done: { bytes: number; files: number }): void;
}

/** Downloads files and stores each one as soon as it is complete and verified. */
export async function downloadFiles({ files, client, blobs, signal, onProgress }: DownloadOptions): Promise<void> {
  // When one file fails there is no use in finishing the others.
  const controller = new AbortController();
  const stop = () => controller.abort();
  if (signal.aborted) stop();
  signal.addEventListener('abort', stop, { once: true });
  const done = { bytes: 0, files: 0 };
  try {
    await inParallel(files, async (file) => {
      let received = 0;
      const setReceived = (bytes: number) => {
        done.bytes += bytes - received;
        received = bytes;
        onProgress(done);
      };
      try {
        await blobs.put(file.hash, await client.getFile(file, { signal: controller.signal, onProgress: setReceived }));
        done.files += 1;
        setReceived(file.bytes);
      } catch (error) {
        stop();
        // Half a file is worth nothing.
        setReceived(0);
        throw error;
      }
    });
  } finally {
    signal.removeEventListener('abort', stop);
  }
}
