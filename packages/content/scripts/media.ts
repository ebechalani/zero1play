// Reads the finished drawings and sounds. They are prepared exactly like an upload in
// the admin portal, so a file has the same name (its hash) whichever way it came in.
import { globSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareUpload, type Bytes, type FileRef } from '@zero1/core';

const BUILD = fileURLToPath(new URL('../build', import.meta.url));

export interface Media {
  /** By name, such as `objects/apple`, `backgrounds/bg-beach` or `sounds/drum`. */
  files: Map<string, FileRef>;
  /** By hash. */
  bytes: Map<string, Bytes>;
}

export async function loadMedia(folder = BUILD): Promise<Media> {
  const media: Media = { files: new Map(), bytes: new Map() };
  const paths = globSync('{art/objects,art/backgrounds,sounds}/*.*', { cwd: folder }).sort();
  if (paths.length === 0) throw new Error('There is no artwork yet. Run "npm run art" first.');
  await Promise.all(
    paths.map(async (path) => {
      const { file, bytes, removed } = await prepareUpload(Uint8Array.from(await readFile(join(folder, path))), basename(path));
      // Our own drawings use nothing that the safety filter takes out. Otherwise they would look different in the app.
      if (removed.length > 0) throw new Error(`${path} would lose this: ${removed.join(', ')}`);
      media.files.set(`${basename(dirname(path))}/${basename(path, extname(path))}`, file);
      media.bytes.set(file.hash, bytes);
    }),
  );
  return media;
}
