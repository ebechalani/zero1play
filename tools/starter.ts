// Puts the newest published collection into the app, so that it works from the very
// first start, without internet.
//   node tools/starter.ts                       from VITE_CONTENT_URL (apps/play/.env.production or .env.local)
//   node tools/starter.ts <folder or address>   from somewhere else
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CORE_PACK_ID,
  createContentClient,
  MIME_EXTENSIONS,
  packSigningPayload,
  releaseSigningPayload,
  verifyText,
  type TrustedKeys,
} from '@zero1/core';

const APP = fileURLToPath(new URL('../apps/play', import.meta.url));

/** The published folder of the demo server has the same layout as the one on the web. */
const readFromFolder =
  (folder: string): typeof fetch =>
  async (input) => {
    const path = String(input).slice('folder://content/'.length);
    const bytes = await readFile(join(folder, path)).catch(() => null);
    return bytes ? new Response(Uint8Array.from(bytes)) : new Response(null, { status: 404 });
  };

export async function buildStarter({ source, trustedKeys, out = join(APP, 'public', 'starter') }: { source: string; trustedKeys: TrustedKeys; out?: string }) {
  const client = /^https?:/.test(source)
    ? createContentClient({ baseUrl: source })
    : createContentClient({ baseUrl: 'folder://content', fetch: readFromFolder(source) });
  const channel = await client.getChannel();
  if (!(await verifyText(releaseSigningPayload(channel), channel.signature, trustedKeys))) {
    throw new Error('The published content is not signed with a key this app trusts. Check VITE_CONTENT_KEYS.');
  }
  const release = await client.getRelease(channel);
  const summary = release.packs.find((pack) => pack.id === CORE_PACK_ID);
  if (!summary) throw new Error(`Release ${release.release} has no core collection.`);
  if (!(await verifyText(packSigningPayload(summary), summary.signature, trustedKeys))) throw new Error('The signature of the core collection is not valid.');
  const { manifest, bytes } = await client.getPack(summary);

  // Files are named by their content, so new ones go beside the old ones. The index names
  // the collection and comes last: a failure before it leaves the old collection intact.
  // Folders are never renamed, because Windows refuses that while a server watches them.
  const folder = join(out, 'files');
  await mkdir(folder, { recursive: true });
  const before = new Set(await readdir(folder));
  const wanted = new Set([`${summary.manifest.hash}.json`]);
  await writeFile(join(folder, `${summary.manifest.hash}.json`), bytes);
  const queue = [...manifest.files];
  const work = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const name = `${file.hash}.${MIME_EXTENSIONS[file.mime]}`;
      wanted.add(name);
      if (before.has(name) && (await stat(join(folder, name))).size === file.bytes) continue;
      await writeFile(join(folder, name), (await client.getFile(file)).bytes);
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  await writeFile(join(out, 'index.json'), JSON.stringify({ release, summary }));
  await Promise.all([...before].filter((name) => !wanted.has(name)).map((name) => rm(join(folder, name), { force: true })));
  return { release: release.release, files: wanted.size, bytes: summary.bytes + summary.manifest.bytes };
}

/** Reads one VITE_ value the way Vite does for a production build. */
export async function setting(name: string): Promise<string> {
  if (process.env[name] !== undefined) return process.env[name];
  for (const file of ['.env.production.local', '.env.production', '.env.local', '.env']) {
    const path = join(APP, file);
    if (!existsSync(path)) continue;
    const line = (await readFile(path, 'utf8')).split(/\r?\n/).find((text) => text.startsWith(`${name}=`));
    if (line) return line.slice(name.length + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return '';
}

if (import.meta.main) {
  const source = process.argv[2] ?? (await setting('VITE_CONTENT_URL'));
  const keys = await setting('VITE_CONTENT_KEYS');
  if (!source || !keys) {
    console.error('Set VITE_CONTENT_URL and VITE_CONTENT_KEYS in apps/play/.env.production first, or run "npm run setup" for the local demo.');
    process.exit(1);
  }
  const { release, files, bytes } = await buildStarter({ source, trustedKeys: JSON.parse(keys) as TrustedKeys });
  console.log(`The app now ships with release ${release}: ${files} files, ${(bytes / 1e6).toFixed(1)} MB.`);
}
