// Building blocks for engine configurations.
import { zId, type Catalog, type Difficulty, type EngineId } from '@zero1/core';
import { z } from 'zod';

/** A list of resource ids without repetitions. */
export const zIds = (max = 200) =>
  z
    .array(zId)
    .max(max)
    .default([])
    .transform((ids) => [...new Set(ids)]);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Settings that exist once per difficulty. Whatever is missing takes the default of its level. */
export function zLevels<S extends z.ZodRawShape>(shape: S, defaults: Record<Difficulty, z.output<z.ZodObject<S>>>) {
  const level = (n: Difficulty) => z.preprocess((value) => ({ ...defaults[n], ...(isRecord(value) ? value : {}) }), z.object(shape));
  return z.preprocess((value) => (isRecord(value) ? value : {}), z.object({ 1: level(1), 2: level(2), 3: level(3) }));
}

/** Changes one level setting. */
export function setLevel<C extends { levels: Record<Difficulty, object> }>(config: C, level: Difficulty, patch: Partial<C['levels'][Difficulty]>): C {
  return { ...config, levels: { ...config.levels, [level]: { ...config.levels[level], ...patch } } };
}

/** Template preset, then the administrator's level settings below it. */
export function startingConfig(engineId: EngineId, catalog: Catalog, preset: Record<string, unknown> = {}): Record<string, unknown> {
  const presetLevels = isRecord(preset.levels) ? preset.levels : {};
  const catalogLevels: Record<string, unknown> = { ...catalog.difficulty[engineId] };
  const levels = Object.fromEntries(
    (['1', '2', '3'] as const).map((n) => [n, { ...(isRecord(catalogLevels[n]) ? catalogLevels[n] : {}), ...(isRecord(presetLevels[n]) ? presetLevels[n] : {}) }]),
  );
  return { ...preset, levels };
}
