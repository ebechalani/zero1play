// Puts the complete Zero1 collection beside the administration portal, which offers it
// to a library that is still empty, such as that of a new Supabase project.
//   node tools/collection.ts
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIME_EXTENSIONS, type FileRef } from '@zero1/core';
import { starterItems } from '@zero1/content';
import { ENGINES } from '@zero1/engines/logic.ts';
import { loadMedia } from '../packages/content/scripts/media.ts';

const out = fileURLToPath(new URL('../apps/admin/public/collection', import.meta.url));
const folder = join(out, 'files');
const nameOf = ({ hash, mime }: FileRef) => `${hash}.${MIME_EXTENSIONS[mime]}`;

const media = await loadMedia();
const items = starterItems({ files: media.files, engines: ENGINES, now: new Date().toISOString() });
const files = [...new Map([...media.files.values()].map((file) => [file.hash, file])).values()];

await mkdir(folder, { recursive: true });
const before = new Set(await readdir(folder));
await Promise.all(files.filter((file) => !before.has(nameOf(file))).map((file) => writeFile(join(folder, nameOf(file)), media.bytes.get(file.hash)!)));
// The list comes after the files it speaks of, and what no list needs goes last.
await writeFile(join(out, 'index.json'), JSON.stringify({ items }));
const wanted = new Set(files.map(nameOf));
await Promise.all([...before].filter((name) => !wanted.has(name)).map((name) => rm(join(folder, name), { force: true })));

const bytes = files.reduce((sum, file) => sum + file.bytes, 0);
console.log(`The portal can offer the Zero1 collection: ${items.length} items, ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB.`);
