// Builds the website into apps/play/dist: npm run build:play
// `npm run setup` leaves the address of the demo library in apps/play/.env.local, and Vite would build it in.
// It means nothing to any other computer, so a website without a library of its own gets no address at all.
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onlineLibrary } from './starter.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { address, keys } = await onlineLibrary();
const { status, error } = spawnSync(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', 'apps/play/vite.config.ts', ...process.argv.slice(2)], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, VITE_CONTENT_URL: address, VITE_CONTENT_KEYS: keys },
});
if (error) throw error;
if (status !== 0) process.exit(status ?? 1);

const { packs } = JSON.parse(await readFile(join(ROOT, 'apps', 'play', 'public', 'starter', 'index.json'), 'utf8').catch(() => '{}')) as { packs?: unknown[] };
if (address) console.log(`\nNew content comes from ${address}`);
else if (packs) console.log(`\nThis website has no library on the internet. All ${packs.length} packs are inside.`);
else console.warn('\nThis website has no library on the internet and holds the core collection only. With all packs: npm run starter -- --packs, then build again.');
