import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSigningKey } from '@zero1/core';
import { openDatabase } from './database.ts';
import { openFiles } from './files.ts';

/** Everything the demo server keeps lives in this folder, which Git ignores. */
export const DATA_FOLDER = process.env.ZERO1_DATA ?? fileURLToPath(new URL('../.data', import.meta.url));
export const PORT = Number(process.env.ZERO1_PORT ?? 4010);

interface StoredKey {
  keyId: string;
  publicKey: string;
  privateKey: JsonWebKey;
}

async function signingKey(folder: string): Promise<StoredKey> {
  const path = join(folder, 'signing-key.json');
  try {
    return JSON.parse(await readFile(path, 'utf8')) as StoredKey;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const key = await createSigningKey();
  await writeFile(path, JSON.stringify(key, null, 2), { flag: 'wx' });
  await chmod(path, 0o600);
  return key;
}

export async function openWorkspace(folder = DATA_FOLDER) {
  await mkdir(folder, { recursive: true });
  return {
    folder,
    key: await signingKey(folder),
    files: await openFiles(join(folder, 'public')),
    database: openDatabase(join(folder, 'content.db')),
  };
}
export type Workspace = Awaited<ReturnType<typeof openWorkspace>>;
