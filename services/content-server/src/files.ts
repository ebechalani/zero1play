import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Bytes, Channel } from '@zero1/core';

const HASH = /^[a-f0-9]{64}$/;
const CHANNEL = /^[a-z0-9-]{1,48}$/;
const DAY_MS = 86_400_000;

/** The public folder. It has the same layout as the storage bucket in production. */
export async function openFiles(folder: string) {
  const files = join(folder, 'files');
  const channels = join(folder, 'channels');
  await Promise.all([mkdir(files, { recursive: true }), mkdir(channels, { recursive: true })]);

  /** Written under another name first, so readers never see half a file. */
  const replace = async (path: string, data: Uint8Array | string) => {
    const draft = `${path}.${process.pid}.${Math.random().toString(36).slice(2)}.part`;
    await writeFile(draft, data);
    await rename(draft, path);
  };
  const exists = (path: string) => stat(path).then((info) => info.isFile(), () => false);

  return {
    has: async (hash: string) => HASH.test(hash) && exists(join(files, hash)),
    async read(hash: string): Promise<Bytes | undefined> {
      if (!HASH.test(hash)) return undefined;
      try {
        return Uint8Array.from(await readFile(join(files, hash)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }
    },
    async write(hash: string, bytes: Uint8Array) {
      if (!HASH.test(hash)) throw new RangeError('Not a file name.');
      if (!(await exists(join(files, hash)))) await replace(join(files, hash), bytes);
    },
    async missing(hashes: string[]) {
      const found = new Set(await readdir(files));
      return hashes.filter((hash) => !found.has(hash));
    },
    async readChannel(name: string): Promise<string | undefined> {
      if (!CHANNEL.test(name)) return undefined;
      return readFile(join(channels, `${name}.json`), 'utf8').catch(() => undefined);
    },
    async writeChannel(channel: Channel) {
      if (!CHANNEL.test(channel.channel)) throw new RangeError('Not a channel name.');
      await replace(join(channels, `${channel.channel}.json`), JSON.stringify(channel));
    },
    /** Preview channels stop working after a day. */
    async removeOldPreviews(now = Date.now()) {
      for (const name of await readdir(channels)) {
        if (!name.startsWith('preview-')) continue;
        const path = join(channels, name);
        if (now - (await stat(path)).mtimeMs > DAY_MS) await unlink(path);
      }
    },
  };
}
export type ContentFiles = Awaited<ReturnType<typeof openFiles>>;
