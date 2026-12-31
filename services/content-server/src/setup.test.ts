// The set-up a new user runs first: it must be complete, repeatable, and never undo an administrator's work.
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CORE_PACK_ID, createSigningKey, type PackSummary } from '@zero1/core';
import { buildStarter } from '../../../tools/starter.ts';
import { createLocalPublisher } from './publishing.ts';
import { addAdmins, addContent } from './setup.ts';
import { openWorkspace, type Workspace } from './workspace.ts';

let folder: string;
let workspace: Workspace;
beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'zero1-setup-'));
  workspace = await openWorkspace(join(folder, 'data'));
});
afterAll(async () => {
  workspace.database.close();
  await rm(folder, { recursive: true, force: true });
});

it('adds the administrators and the whole library, and nothing twice', async () => {
  const { database, files } = workspace;
  expect(await addAdmins(database)).toBe(2);
  expect(await addAdmins(database)).toBe(0);
  const first = await addContent(database, files);
  expect(first.added).toBeGreaterThan(1000);
  expect(await addContent(database, files, '2030-01-01T00:00:00.000Z')).toEqual({ added: 0, renewed: 0, kept: 0 });
}, 60_000);

it('publishes it without a problem and puts the core collection into the app, or everything', async () => {
  const { database, files, key, folder: data } = workspace;
  const publisher = createLocalPublisher(database, files, key);
  expect((await publisher.preview()).problems.filter(({ level }) => level === 'error')).toEqual([]);
  await publisher.publish({ who: 'Test', title: { en: 'First' }, notes: {} });

  const out = join(folder, 'starter');
  const build = (trustedKeys = { [key.keyId]: key.publicKey }, packs = false) => buildStarter({ source: join(data, 'public'), trustedKeys, packs, out });
  const { release, files: count } = await build();
  expect(release).toBe(1);
  const index = JSON.parse(await readFile(join(out, 'index.json'), 'utf8'));
  expect(index.summary.id).toBe(CORE_PACK_ID);
  expect(index.packs).toBeUndefined();

  // The installers have every pack inside. Then a website needs less again.
  const all = await build(undefined, true);
  const { packs } = JSON.parse(await readFile(join(out, 'index.json'), 'utf8')) as { packs: PackSummary[] };
  expect(packs).toHaveLength(all.packs);
  expect(packs.length).toBeGreaterThan(10);
  const inside = await readdir(join(out, 'files'));
  expect(inside).toHaveLength(all.files);
  for (const { manifest } of packs) expect(inside).toContain(`${manifest.hash}.json`);
  await build();
  const names = await readdir(join(out, 'files'));
  expect(names).toHaveLength(count);

  // Building again repairs what is damaged and clears what no longer belongs there.
  const picture = names.find((name) => name.endsWith('.svg'))!;
  await writeFile(join(out, 'files', picture), 'half a pic');
  await writeFile(join(out, 'files', 'old.svg'), 'old');
  await build();
  expect((await readdir(join(out, 'files'))).sort()).toEqual(names.sort());
  expect((await readFile(join(out, 'files', picture))).length).toBeGreaterThan(100);

  // Content signed by somebody else never gets into the app.
  await expect(build({ [key.keyId]: (await createSigningKey()).publicKey })).rejects.toThrow(/not signed/);
  await expect(build({})).rejects.toThrow(/not signed/);
}, 60_000);

it('leaves alone what an administrator changed or deleted', async () => {
  const { database, files } = workspace;
  const cow = database.items.list().find((item) => item.kind === 'resource' && item.id === 'cow')!;
  database.items.saveMany([{ ...cow, data: { ...cow.data, tags: ['mine'] }, baseVersion: cow.version }], 'Somebody');
  database.items.remove('resource', 'horse', 'Somebody');
  expect(await addContent(database, files)).toEqual({ added: 0, renewed: 0, kept: 2 });
  database.items.remove('resource', 'cow', 'Somebody');
});
