// The ready-made games in which things belong together.
import { type Activity, type FileRef, type Resource } from '@zero1/core';
import { starterItems } from '@zero1/content';
import { expect, it } from 'vitest';
import { ENGINES } from '../logic.ts';
import type { DragConfig } from './logic.ts';

/** Every picture has a file of its own. What is in it does not matter here. */
const fileOf = (name: string): FileRef => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime: 'image/svg+xml', bytes: 1000 });
const files = Object.assign(new Map<string, FileRef>(), { get: fileOf });
const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
const related = new Map(items.flatMap(({ kind, data }) => (kind === 'resource' ? [[data.id, (data as Resource).related] as const] : [])));
const games = items.flatMap(({ kind, data }) => {
  const { engine, config } = data as Activity;
  return kind === 'activity' && engine.id === 'drag-drop' && (config as DragConfig).mode === 'pairs' ? [[data.id, (config as DragConfig).pairs] as const] : [];
});

it.each(games)('%s has a single right place for every picture', (_, pairs) => {
  expect(pairs.length).toBeGreaterThanOrEqual(5);
  const goTogether = (a: string, b: string) => related.get(a)!.includes(b) || related.get(b)!.includes(a);
  expect(pairs.flatMap(({ a }, i) => pairs.flatMap(({ b }, j) => (i !== j && goTogether(a, b) ? `${a} and ${b}` : [])))).toEqual([]);
});
