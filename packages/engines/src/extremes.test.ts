// Teachers can set everything as they like. Whatever they choose, a game must get ready: rounds that
// are never finished would freeze the whole app, and no test can stop itself then. So another thread
// makes the rounds, and this one looks at the clock.
import { Worker } from 'node:worker_threads';
import { CATALOG } from '@zero1/content';
import { expect, it } from 'vitest';
import type { Trial } from './extremes.worker.ts';

const THREADS = 2;
/** Even a very busy computer has made the rounds of one game by then. */
const PATIENCE = 20_000;

const problemsOf = (templates: string[]) =>
  new Promise<string[]>((resolve) => {
    const problems: string[] = [];
    const worker = new Worker(new URL('./extremes.worker.ts', import.meta.url), { workerData: templates });
    let last = 'the beginning';
    const tooLong = () => {
      problems.push(`${last}: never gets ready`);
      void worker.terminate();
    };
    // Loading everything takes a while as well.
    let clock = setTimeout(tooLong, 3 * PATIENCE);
    worker.on('message', ({ name, problem }: Trial) => {
      last = name;
      if (problem) problems.push(`${name}: ${problem}`);
      clearTimeout(clock);
      clock = setTimeout(tooLong, PATIENCE);
    });
    worker.on('error', (error) => problems.push(`${last}: ${String(error)}`));
    worker.on('exit', () => {
      clearTimeout(clock);
      resolve(problems);
    });
  });

it('gets every game ready, with every setting at its smallest and at its largest', { timeout: 180_000 }, async () => {
  const ids = CATALOG.templates.map(({ id }) => id);
  const parts = Array.from({ length: THREADS }, (_, thread) => ids.filter((_, i) => i % THREADS === thread));
  expect((await Promise.all(parts.map(problemsOf))).flat()).toEqual([]);
});
