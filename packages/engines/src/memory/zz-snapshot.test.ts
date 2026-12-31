import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { planActivity, type Activity, type FileRef, type Resource, type Difficulty } from '@zero1/core';
import { CATALOG, starterItems } from '@zero1/content';
import { CORE_RESOURCES, PACK_RESOURCES } from '@zero1/content/resources/index.ts';
import { pictureName } from '@zero1/content/resources/define.ts';
import { SOUNDS } from '../../../content/sounds/index.ts';
import { ENGINES } from '../logic.ts';
const file = (name: string, mime: FileRef['mime']): FileRef => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime, bytes: 1000 });
const pictures = [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()].flatMap((seed) => pictureName(seed) ?? []);
const files = new Map([...pictures.map((n) => [n, file(n, 'image/svg+xml')] as const), ...SOUNDS.map(({ id }) => [`sounds/${id}`, file(id, 'audio/wav')] as const)]);
it('same as before', () => {
  const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
  const activities = items.filter((i) => i.kind === 'activity').map((i) => i.data as Activity).filter((a) => a.engine.id === 'memory' && ['memory-pictures', 'memory-shadows', 'memory-words'].includes(a.templateId!));
  const resources = new Map(items.filter((i) => i.kind === 'resource').map((i) => [i.id, i.data as Resource]));
  const out: Record<string, unknown> = {};
  for (const a of activities) for (const lang of a.languages) for (const difficulty of [1, 2, 3] as Difficulty[]) for (const seed of [1, 2, 3, 4])
    out[`${a.id} ${lang} ${difficulty} ${seed}`] = planActivity(a, ENGINES, { resource: (id) => resources.get(id), catalog: CATALOG }, { lang, difficulty, numerals: 'western', seed }).rounds;
  for (const a of activities) out[a.id] = a.config;
  const path = process.env.SNAP!;
  if (!existsSync(path)) writeFileSync(path, JSON.stringify(out));
  const before = JSON.parse(readFileSync(path, 'utf8'));
  console.log(Object.keys(before).length, 'plans of', activities.length);
  for (const [key, value] of Object.entries(before)) if (key.includes(' ')) expect(out[key], key).toEqual(value); else expect(out[key]).toMatchObject(value as object);
});
