// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zCraneConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type CraneConfig = z.output<typeof zCraneConfig>;

/** Plain data only. */
export interface CraneRound {
  number: number;
}

export const crane: EngineLogic<CraneConfig, CraneRound> = {
  id: 'crane',
  version: '1.0.0',
  name: text('The crane', 'La grue', 'الرَّافِعَة'),
  description: text('The crane', 'La grue', 'الرافعة'),
  schema: zCraneConfig,

  createConfig: ({ catalog, preset }) => zCraneConfig.parse(startingConfig('crane', catalog, preset)),
  instructions: () => text('The crane', 'La grue', 'الرَّافِعَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
