// Starts everything for working on this computer: the demo content server, the app,
// and the administration portal. Ctrl+C stops all of them.
//   npm run dev                 all three
//   npm run dev -- play         only some of them: server, play, admin
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = ['node_modules/vite/bin/vite.js', '--config'];
const PARTS = {
  server: { args: ['--watch-path=services/content-server/src', 'services/content-server/src/main.ts'], url: 'http://localhost:4010', color: 36 },
  play: { args: [...vite, 'apps/play/vite.config.ts'], url: 'http://localhost:5173', color: 34 },
  admin: { args: [...vite, 'apps/admin/vite.config.ts'], url: 'http://localhost:5174', color: 35 },
};

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !(name in PARTS));
if (unknown.length > 0) {
  console.error(`Unknown: ${unknown.join(', ')}. Choose from ${Object.keys(PARTS).join(', ')}.`);
  process.exit(1);
}
if (!existsSync(new URL('../services/content-server/.data', import.meta.url)) && wanted.length === 0) {
  console.error('The demo content is not there yet. Run "npm run setup" once, then "npm run dev".');
  process.exit(1);
}

const names = wanted.length > 0 ? wanted : Object.keys(PARTS);
let stopping = false;
const children = names.map((name) => {
  const { args, color } = PARTS[name];
  const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '1' } });
  const label = `\x1b[${color}m${name.padEnd(6)}\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    let rest = '';
    stream.setEncoding('utf8').on('data', (text) => {
      const lines = (rest + text).split('\n');
      rest = lines.pop();
      for (const line of lines) if (line.trim()) console.log(label + line);
    });
  }
  child.on('exit', (code) => {
    if (stopping) return;
    console.log(`${label}stopped (${code}). Stopping the others.`);
    stop(code ?? 1);
  });
  return child;
});
console.log(names.map((name) => `${name.padEnd(6)} ${PARTS[name].url}`).join('\n'));

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  setTimeout(() => process.exit(code), 500).unref();
  process.exitCode = code;
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
