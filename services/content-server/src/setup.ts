// `npm run setup` prepares the demo on this computer: the administrators, the Zero1
// library, the first release, and the collection inside the app.
//
// It is safe to run again. Whatever was changed in the portal stays as it is; only
// items nobody has touched are brought up to date.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ITEM_SCHEMAS, type SaveInput } from '@zero1/core';
import { starterItems } from '@zero1/content';
import { loadMedia } from '../../../packages/content/scripts/media.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { buildStarter } from '../../../tools/starter.ts';
import { hashPassword } from './auth.ts';
import type { ContentDatabase } from './database.ts';
import type { ContentFiles } from './files.ts';
import { createLocalPublisher } from './publishing.ts';
import { openWorkspace, PORT } from './workspace.ts';

const WHO = 'Zero1 setup';
const REPO = fileURLToPath(new URL('../../..', import.meta.url));

export async function addAdmins(database: ContentDatabase): Promise<number> {
  if (database.admins.count() > 0) return 0;
  const { admins } = JSON.parse(await readFile(new URL('../demo-admins.json', import.meta.url), 'utf8')) as {
    admins: { name: string; email: string; password: string }[];
  };
  for (const { name, email, password } of admins) database.admins.add({ id: randomUUID(), name, email, password: await hashPassword(password) });
  return admins.length;
}

/** The same content gives the same text, whenever it was written and in whatever order its fields came. */
const essence = ({ kind, data }: Pick<SaveInput, 'kind' | 'data'>) => JSON.stringify({ ...ITEM_SCHEMAS[kind].parse(data), createdAt: '', updatedAt: '', version: 0 });

/** Adds what is missing, and renews what only this script has ever written. */
export async function addContent(database: ContentDatabase, files: ContentFiles, now = new Date().toISOString()): Promise<{ added: number; renewed: number; kept: number }> {
  const media = await loadMedia();
  for (const file of media.files.values()) {
    await files.write(file.hash, media.bytes.get(file.hash)!);
    database.files.add(file, WHO);
  }
  const known = new Map(database.items.list().map((item) => [`${item.kind}:${item.id}`, item]));
  const removed = new Set(database.items.removed().map((item) => `${item.kind}:${item.id}`));
  const changes: SaveInput[] = [];
  const result = { added: 0, renewed: 0, kept: 0 };
  for (const item of starterItems({ files: media.files, engines: ENGINES, now })) {
    const key = `${item.kind}:${item.id}`;
    const current = known.get(key);
    if (current && essence(current) === essence(item)) continue;
    // An administrator deleted or edited it. That decision stands.
    if (removed.has(key) || (current && current.updatedBy !== WHO)) {
      result.kept++;
      continue;
    }
    if (current) result.renewed++;
    else result.added++;
    changes.push({ ...item, baseVersion: current?.version ?? null });
  }
  if (changes.length > 0) database.items.saveMany(changes, WHO);
  return result;
}

const MARK = '# Written by "npm run setup" for the demo on this computer.';

/** Tells the app where the demo content is. Never touches a file somebody wrote by hand. */
async function configureApp(key: { keyId: string; publicKey: string }): Promise<string> {
  const path = join(REPO, 'apps', 'play', '.env.local');
  const lines = [MARK, `VITE_CONTENT_URL=http://localhost:${PORT}/content`, `VITE_CONTENT_KEYS=${JSON.stringify({ [key.keyId]: key.publicKey })}`, ''].join('\n');
  if (existsSync(path) && !(await readFile(path, 'utf8')).startsWith(MARK)) {
    return `apps/play/.env.local is yours, so it was left alone. The demo needs these lines in it:\n${lines}`;
  }
  await writeFile(path, lines);
  return 'The app is connected to the demo content (apps/play/.env.local).';
}

async function setUp() {
  const { database, files, key, folder } = await openWorkspace();
  try {
    const admins = await addAdmins(database);
    if (admins > 0) console.log(`${admins} demo administrators added. Their sign-in details are in services/content-server/demo-admins.json.`);

    const { added, renewed, kept } = await addContent(database, files);
    console.log(`Library: ${added} items added, ${renewed} renewed, ${kept} left as you changed them.`);

    if (database.releases.list().length === 0 || added + renewed > 0) {
      const publisher = createLocalPublisher(database, files, key);
      const { problems } = await publisher.preview();
      for (const { level, message } of problems) console.log(`  ${level}: ${message.en}`);
      const first = database.releases.list().length === 0;
      const { release, packs } = await publisher.publish({
        who: WHO,
        title: first
          ? { en: 'The first collection', fr: 'La première collection', ar: 'المجموعة الأولى' }
          : { en: 'New discoveries', fr: 'Nouvelles découvertes', ar: 'اكتشافات جديدة' },
        notes: {},
      });
      console.log(`Release ${release} published with ${packs.length} packs.`);
    }

    const starter = await buildStarter({ source: join(folder, 'public'), trustedKeys: { [key.keyId]: key.publicKey } });
    console.log(`The app ships with release ${starter.release}: ${starter.files} files, ${(starter.bytes / 1e6).toFixed(1)} MB.`);
    console.log(await configureApp(key));
  } finally {
    database.close();
  }
}

if (import.meta.main) await setUp();
