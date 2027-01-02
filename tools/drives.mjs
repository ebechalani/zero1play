// Plays every kind of game in a real browser, with all *.drive.mjs files of packages/engines.
// One computer needs about an hour, and it should have nothing else to do meanwhile.
//
//   npm run test:games                   all of them
//   npm run test:games -- chess clock    these kinds of games
//   npm run test:games -- 2/6            the second of six parts, for six computers
//
// E2E_BROWSER=webkit plays in the engine of Safari.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { globSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isWorkbenchThere, workbenchThere } from './lib/browser.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** Each of them plays three of its checks at a time. */
const AT_ONCE = Math.max(1, Math.floor(availableParallelism() / 2));
/** The workbench remembers all that it has ever shown. After so many kinds of games it starts afresh. */
const PER_WORKBENCH = 12;
const LONGEST_MS = 20 * 60_000;

const files = Map.groupBy(globSync('packages/engines/src/*/*.drive.mjs', { cwd: ROOT }).sort(), (file) => basename(dirname(file)));
const wanted = process.argv.slice(2);
const [part, parts] = (/^(\d+)\/(\d+)$/.exec(wanted[0] ?? '') ?? []).slice(1).map(Number);
const names = parts ? [...files.keys()].filter((_, i) => i % parts === part - 1) : wanted.length > 0 ? wanted : [...files.keys()];
const unknown = names.filter((name) => !files.has(name));
if (unknown.length > 0 || names.length === 0) {
  console.error(`Unknown: ${unknown.join(', ') || wanted[0]}. Choose from ${[...files.keys()].join(', ')}.`);
  process.exit(1);
}

/** Starts a workbench, unless one is already running. Returns how to close it. */
async function openWorkbench() {
  const workbench = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'apps/workbench/vite.config.ts'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] });
  let said = '';
  workbench.stderr.setEncoding('utf8').on('data', (text) => void (said += text));
  const closed = once(workbench, 'exit');
  // It ends at once when another one is running.
  await Promise.race([workbenchThere(), closed]);
  if (!(await isWorkbenchThere())) {
    console.error(`The workbench does not start.\n${said}`);
    process.exit(1);
  }
  return () => {
    workbench.kill();
    return closed;
  };
}

async function play(name) {
  const start = Date.now();
  const results = [];
  for (const file of files.get(name)) {
    const game = spawn(process.execPath, [file], { cwd: ROOT, timeout: LONGEST_MS });
    let said = '';
    for (const stream of [game.stdout, game.stderr]) stream.setEncoding('utf8').on('data', (text) => void (said += text));
    const [code] = await once(game, 'close');
    results.push({ isFine: code === 0, lines: said.trim().split('\n') });
  }
  const isFine = results.every((result) => result.isFine);
  console.log(`${isFine ? 'ok     ' : 'FAILED '} ${name}: ${results.map(({ lines }) => lines.at(-1)).join(', ')}, ${((Date.now() - start) / 60_000).toFixed(1)} minutes`);
  // What was said about the checks that failed, or that had to begin twice.
  const said = results.flatMap(({ lines }) => lines.slice(0, -1)).filter((line) => !/^(ok|left out) /.test(line));
  if (said.length > 0) console.log(said.join('\n'));
  return isFine;
}

const failed = [];
for (let i = 0; i < names.length; i += PER_WORKBENCH) {
  const close = await openWorkbench();
  const waiting = names.slice(i, i + PER_WORKBENCH);
  const again = [];
  const worker = async () => {
    for (let name = waiting.shift(); name; name = waiting.shift()) if (!(await play(name))) again.push(name);
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  // Some checks wait for a short moment, and a busy computer may miss it. So these games get the computer for themselves.
  for (const name of again) {
    console.log(`Once more, alone: ${name}`);
    if (!(await play(name))) failed.push(name);
  }
  await close();
}
console.log(failed.length === 0 ? `All fine, ${names.length} of ${files.size} kinds of games.` : `Something is wrong in ${failed.join(', ')}.`);
process.exit(failed.length === 0 ? 0 : 1);
