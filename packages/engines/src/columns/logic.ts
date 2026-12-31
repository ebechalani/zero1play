// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zColumnsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ColumnsConfig = z.output<typeof zColumnsConfig>;

/** Plain data only. */
export interface ColumnsRound {
  number: number;
}

export const columns: EngineLogic<ColumnsConfig, ColumnsRound> = {
  id: 'columns',
  version: '1.0.0',
  name: text('Sums in columns', 'Pose l’opération', 'الْحِسَابُ الْعَمُودِيّ'),
  description: text('Sums in columns', 'Pose l’opération', 'الحساب العمودي'),
  schema: zColumnsConfig,

  createConfig: ({ catalog, preset }) => zColumnsConfig.parse(startingConfig('columns', catalog, preset)),
  instructions: () => text('Sums in columns', 'Pose l’opération', 'الْحِسَابُ الْعَمُودِيّ'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
