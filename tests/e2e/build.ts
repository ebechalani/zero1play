// Builds the website and the portal as they are published, once for all tests, with the
// addresses of the test internet. The demo on this computer is only read, never changed.
//   E2E_BUILT=1 npm run test:e2e      uses the files of the last run again
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ADMIN_FILES, CONTENT_URL, DEMO, PLAY_FILES, PLAY_URL, REPO } from './places.ts';

const run = promisify(execFile);

export default async function build() {
  if (!existsSync(join(DEMO, 'content.db'))) throw new Error('The demo content is missing. Run "npm run setup" once, then "npm run test:e2e".');
  if (process.env.E2E_BUILT && existsSync(PLAY_FILES) && existsSync(ADMIN_FILES)) return;
  const { packs } = JSON.parse(await readFile(join(REPO, 'apps', 'play', 'public', 'starter', 'index.json'), 'utf8')) as { packs?: unknown };
  if (packs) throw new Error('Every pack is inside the app, as in an installer, but these tests download them. Run "npm run starter" first.');
  const { keyId, publicKey } = JSON.parse(await readFile(join(DEMO, 'signing-key.json'), 'utf8')) as { keyId: string; publicKey: string };
  const env = { ...process.env, VITE_CONTENT_URL: CONTENT_URL, VITE_CONTENT_KEYS: JSON.stringify({ [keyId]: publicKey }), VITE_PLAY_URL: PLAY_URL };
  const vite = (config: string, out: string) =>
    run(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', config, '--outDir', out, '--emptyOutDir', '--logLevel', 'warn'], { cwd: REPO, env, maxBuffer: 1e8 });
  await vite('apps/play/vite.config.ts', PLAY_FILES);
  await vite('apps/admin/vite.config.ts', ADMIN_FILES);
}
