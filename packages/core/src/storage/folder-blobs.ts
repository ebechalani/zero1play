import { MIME_EXTENSIONS, type Mime } from '../schema/index.ts';
import { sha256 } from '../util/hash.ts';
import { toStorageError } from './errors.ts';
import { createQueue } from './queue.ts';
import type { BlobStore } from './types.ts';

/** A folder on the device that belongs to us alone. */
export interface FileDriver {
  /**
   * All or nothing: write under a temporary name in the same folder, then rename.
   * After a crash, half a picture under its final name would count as stored.
   */
  write(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
  read(name: string): Promise<Uint8Array<ArrayBuffer>>;
  remove(name: string): Promise<void>;
  /** Names and sizes of the files in the folder. Asked for once per start; names that are not ours are ignored. */
  list(): Promise<{ name: string; bytes: number }[]>;
}

const FILE_NAME = /^([a-f0-9]{64})\.([a-z0-9]+)$/;
const MIME_OF_EXTENSION = new Map(Object.entries(MIME_EXTENSIONS).map(([mime, extension]) => [extension as string, mime as Mime]));

interface FolderEntry {
  name: string;
  mime: Mime;
  bytes: number;
}

async function readFolder(files: FileDriver): Promise<Map<string, FolderEntry>> {
  const entries = new Map<string, FolderEntry>();
  for (const { name, bytes } of await files.list()) {
    const [, hash, extension = ''] = FILE_NAME.exec(name) ?? [];
    const mime = MIME_OF_EXTENSION.get(extension);
    if (hash && mime) entries.set(hash, { name, mime, bytes });
  }
  return entries;
}

/** Keeps each file as `<hash>.<extension>`, so the folder alone tells what is stored. */
export function createFolderBlobs(files: FileDriver): BlobStore {
  const inOrder = createQueue();
  const run = <T>(hash: string, work: () => Promise<T>): Promise<T> =>
    inOrder(hash, work).catch((error: unknown) => {
      throw toStorageError(error);
    });

  let listing: Promise<Map<string, FolderEntry>> | undefined;
  /** What is in the folder. Read once, then kept up to date by our own changes. */
  function folder(): Promise<Map<string, FolderEntry>> {
    listing ??= readFolder(files).catch((error: unknown) => {
      listing = undefined;
      throw toStorageError(error);
    });
    return listing;
  }

  /** After a failure: a file that somebody else has removed is simply not stored. Anything else is an error. */
  async function throwUnlessGone(hash: string, error: unknown): Promise<void> {
    listing = undefined;
    if ((await folder()).has(hash)) throw error;
  }

  return {
    has: (hash) => run(hash, async () => (await folder()).has(hash)),
    missing: async (hashes) => {
      const stored = await folder();
      return hashes.filter((hash) => !stored.has(hash));
    },
    get: (hash) =>
      run(hash, async () => {
        const entry = (await folder()).get(hash);
        if (!entry) return undefined;
        try {
          const bytes = await files.read(entry.name);
          if ((await sha256(bytes)) === hash) return { bytes, mime: entry.mime };
          // A power cut can leave the right name on the wrong bytes. Without them the file
          // counts as missing, so it can be downloaded again.
          await files.remove(entry.name);
          (await folder()).delete(hash);
        } catch (error) {
          await throwUnlessGone(hash, error);
        }
        return undefined;
      }),
    put: (hash, { bytes, mime }) =>
      run(hash, async () => {
        const name = `${hash}.${MIME_EXTENSIONS[mime]}`;
        // The name becomes a path. Nothing but a hash may get that far.
        if (!FILE_NAME.test(name)) throw new TypeError(`"${name}" is not the name of a stored file`);
        const before = (await folder()).get(hash);
        await files.write(name, bytes);
        (await folder()).set(hash, { name, mime, bytes: bytes.byteLength });
        if (before && before.name !== name) await files.remove(before.name);
      }),
    delete: async (hashes) => {
      for (const hash of hashes) {
        await run(hash, async () => {
          const entry = (await folder()).get(hash);
          if (!entry) return;
          await files.remove(entry.name).catch((error: unknown) => throwUnlessGone(hash, error));
          (await folder()).delete(hash);
        });
      }
    },
    list: async () => [...(await folder())].map(([hash, { bytes }]) => ({ hash, bytes })),
  };
}
