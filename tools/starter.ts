// Puts the newest published collection into the app, so that it works from the very
// first start, without internet.
//   npm run starter                          the core collection, for the website
//   npm run starter -- --packs               every pack as well, for the installers
//   npm run starter -- <folder or address>   from somewhere else
// It comes from VITE_CONTENT_URL (apps/play/.env.production), or from the demo of this computer.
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
/** What `npm run setup` has made on this computer. */
const DEMO = fileURLToPath(new URL('../services/content-server/.data', import.meta.url));

/** The published folder of the demo server has the same layout as the one on the web. */
const readFromFolder =
  (folder: string): typeof fetch =>
  async (input) => {
    const path = String(input).slice('folder://content/'.length);
    const bytes = await readFile(join(folder, path)).catch(() => null);
    return bytes ? new Response(Uint8Array.from(bytes)) : new Response(null, { status: 404 });
  };

interface StarterOptions {
  source: string;
  trustedKeys: TrustedKeys;
  /** Every published pack goes into the app, not only the core collection. */
  packs?: boolean;
  out?: string;
}

export async function buildStarter({ source, trustedKeys, packs = false, out = join(APP, 'public', 'starter') }: StarterOptions) {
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
  const others = packs ? release.packs.filter((pack) => pack !== summary) : [];
  const inside = [];
  for (const pack of [summary, ...others]) {
    if (!(await verifyText(packSigningPayload(pack), pack.signature, trustedKeys))) throw new Error(`The signature of "${pack.id}" is not valid.`);
    inside.push({ pack, ...(await client.getPack(pack)) });
  }

  // Files are named by their content, so new ones go beside the old ones. The index names
  // the collection and comes last: a failure before it leaves the old collection intact.
  // Folders are never renamed, because Windows refuses that while a server watches them.
  const folder = join(out, 'files');
  await mkdir(folder, { recursive: true });
  const before = new Set(await readdir(folder));
  const wanted = new Set<string>();
  for (const { pack, bytes } of inside) {
    wanted.add(`${pack.manifest.hash}.json`);
    await writeFile(join(folder, `${pack.manifest.hash}.json`), bytes);
  }
  // Packs share most of their pictures with the collection.
  const files = new Map(inside.flatMap(({ manifest }) => manifest.files).map((file) => [file.hash, file]));
  const queue = [...files.values()];
  const work = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const name = `${file.hash}.${MIME_EXTENSIONS[file.mime]}`;
      wanted.add(name);
      if (before.has(name) && (await stat(join(folder, name))).size === file.bytes) continue;
      await writeFile(join(folder, name), (await client.getFile(file)).bytes);
    }
  };
  await Promise.all(Array.from({ length: 8 }, work));
  await writeFile(join(out, 'index.json'), JSON.stringify({ release, summary, ...(packs && { packs: others }) }));
  await Promise.all([...before].filter((name) => !wanted.has(name)).map((name) => rm(join(folder, name), { force: true })));
  const sum = [...files.values(), ...inside.map(({ pack }) => pack.manifest)].reduce((all, { bytes }) => all + bytes, 0);
  return { release: release.release, packs: others.length, files: wanted.size, bytes: sum };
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

const readKeys = (text: string) => JSON.parse(text || '{}') as TrustedKeys;

/** The library on the internet and its public keys. The demo has an address as well, but only on this computer. */
export async function onlineLibrary(): Promise<{ address: string; keys: string }> {
  const address = await setting('VITE_CONTENT_URL');
  if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(address)) return { address: '', keys: '' };
  return { address, keys: await setting('VITE_CONTENT_KEYS') };
}

/** What is published: on the internet, or else in the demo of this computer. Null when there is neither. */
async function findContent(demo = DEMO): Promise<Pick<StarterOptions, 'source' | 'trustedKeys'> | null> {
  const { address, keys } = await onlineLibrary();
  if (address) return { source: address, trustedKeys: readKeys(keys) };
  const folder = join(demo, 'public');
  if (!existsSync(join(folder, 'channels', 'stable.json'))) return null;
  const { keyId, publicKey } = JSON.parse(await readFile(join(demo, 'signing-key.json'), 'utf8')) as { keyId: string; publicKey: string };
  return { source: folder, trustedKeys: { [keyId]: publicKey } };
}

export const describeStarter = ({ release, packs, files, bytes }: Awaited<ReturnType<typeof buildStarter>>) =>
  `The app now holds release ${release}${packs > 0 ? ` with ${packs} packs` : ''}: ${files} files, ${(bytes / 1e6).toFixed(1)} MB.`;

if (import.meta.main) {
  const given = process.argv.slice(2);
  const elsewhere = given.find((text) => !text.startsWith('--'));
  const content = elsewhere ? { source: elsewhere, trustedKeys: readKeys(await setting('VITE_CONTENT_KEYS')) } : await findContent();
  if (!content) {
    console.error('Set VITE_CONTENT_URL and VITE_CONTENT_KEYS in apps/play/.env.production first, or run "npm run setup" for the demo content.');
    process.exit(1);
  }
  console.log(describeStarter(await buildStarter({ ...content, packs: given.includes('--packs') })));
}
