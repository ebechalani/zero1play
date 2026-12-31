// Sets every setting of a game to its smallest and to its largest value, and makes the rounds.
// This runs beside `extremes.test.ts`, which stops it when a game never gets ready.
import { parentPort, workerData } from 'node:worker_threads';
import { createActivity, createRng, type Activity, type Difficulty, type PlanContext, type Resource, type SettingSpec } from '@zero1/core';
import { CATALOG, starterItems } from '@zero1/content';
import { CORE_RESOURCES, PACK_RESOURCES } from '@zero1/content/resources/index.ts';
import { pictureName } from '@zero1/content/resources/define.ts';
import { SOUNDS } from '../../content/sounds/index.ts';
import { ENGINES } from './logic.ts';

export interface Trial {
  /** The game, its level and what is set, for a reader. */
  name: string;
  problem?: string;
}

const now = '2026-01-01T00:00:00.000Z';
const file = (name: string, mime: string) => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime, bytes: 1000 }) as never;
const pictures = [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()].flatMap((seed) => pictureName(seed) ?? []);
const files = new Map([...pictures.map((name) => [name, file(name, 'image/svg+xml')] as const), ...SOUNDS.map(({ id }) => [`sounds/${id}`, file(id, 'audio/wav')] as const)]);
const items = starterItems({ files, engines: ENGINES, now });
const activities = items.filter(({ kind }) => kind === 'activity').map(({ data }) => data as Activity);
const resources = new Map(items.filter(({ kind }) => kind === 'resource').map(({ data }) => [(data as Resource).id, data as Resource]));

type Config = Record<string, unknown>;
type Change = [name: string, change: (config: Config) => Config];
const report = (trial: Trial) => parentPort!.postMessage(trial);

function endsOf(setting: SettingSpec<Config>, level: Difficulty): Change[] {
  const to = (name: string, set: (config: Config) => Config): Change => [`${setting.id} = ${name}`, set];
  switch (setting.type) {
    case 'toggle': return [false, true].map((value) => to(String(value), (config) => setting.set(config, value, level)));
    case 'number': return [setting.min, setting.max].map((value) => to(String(value), (config) => setting.set(config, value, level)));
    case 'choice': return setting.options.map(({ value }) => to(value, (config) => setting.set(config, value, level)));
    case 'multi': return setting.options.map(({ value }) => to(`only ${value}`, (config) => setting.set(config, [value], level)));
    case 'lines': return [to('one line', (config) => setting.set(config, setting.get(config, level).slice(0, 1), level))];
  }
}

/** Looks for what a child would see as a gap: a number that is none, or nothing at all in a list. */
function gapIn(value: unknown, path = 'round'): string | null {
  if (typeof value === 'number') return Number.isFinite(value) ? null : `${path} is ${value}`;
  if (Array.isArray(value)) {
    for (const [i, part] of value.entries()) {
      const gap = part === undefined ? `${path}[${i}] is missing` : gapIn(part, `${path}[${i}]`);
      if (gap) return gap;
    }
  } else if (value !== null && typeof value === 'object') {
    for (const [key, part] of Object.entries(value)) {
      const gap = gapIn(part, `${path}.${key}`);
      if (gap) return gap;
    }
  }
  return null;
}

for (const id of workerData as string[]) {
  const template = CATALOG.templates.find((one) => one.id === id)!;
  const engine = ENGINES[template.engineId as keyof typeof ENGINES];
  const { config } = activities.find((one) => one.templateId === id) ?? createActivity({ engine, template, catalog: CATALOG, resources: [], lang: 'en', now, id: 'act_new' });
  const settings = (engine.settings as SettingSpec<Config>[]).filter((setting) => setting.visible?.(config) ?? true);
  for (const level of [1, 2, 3] as const) {
    const ends = settings.map((setting) => endsOf(setting, level));
    // Which mode a game has is not a matter of size: that choice stays when everything is small or large.
    const sizes = ends.filter((_, i) => settings[i].type !== 'choice');
    const all = (at: number) => (before: Config) => sizes.reduce((next, own) => own.at(at)![1](next), before);
    for (const [what, change] of [...ends.flat(), ['everything small', all(0)] as Change, ['everything large', all(-1)] as Change]) {
      const name = `${id}, level ${level}: ${what}`;
      report({ name });
      try {
        const context: PlanContext = {
          lang: 'en', numerals: 'western', difficulty: level, rng: createRng(7), catalog: CATALOG, resource: (one) => resources.get(one),
          rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
        };
        const next = engine.schema.parse(change(config));
        const isReady = engine.validate(next, context).every((issue) => issue.level !== 'error');
        const rounds = engine.plan(next, context);
        const gap = gapIn(rounds);
        if (gap) report({ name, problem: gap });
        if (isReady && rounds.length === 0) report({ name, problem: 'has no rounds, and the teacher is not told why' });
      } catch (error) {
        report({ name, problem: String(error) });
      }
    }
  }
}
