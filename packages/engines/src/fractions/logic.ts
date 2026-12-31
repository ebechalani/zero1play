// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zFractionsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type FractionsConfig = z.output<typeof zFractionsConfig>;

/** Plain data only. */
export interface FractionsRound {
  number: number;
}

export const fractions: EngineLogic<FractionsConfig, FractionsRound> = {
  id: 'fractions',
  version: '1.0.0',
  name: text('Fractions', 'Les fractions', 'الْكُسُور'),
  description: text('Fractions', 'Les fractions', 'الكسور'),
  schema: zFractionsConfig,

  createConfig: ({ catalog, preset }) => zFractionsConfig.parse(startingConfig('fractions', catalog, preset)),
  instructions: () => text('Fractions', 'Les fractions', 'الْكُسُور'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
