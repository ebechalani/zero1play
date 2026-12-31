// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zTangramConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type TangramConfig = z.output<typeof zTangramConfig>;

/** Plain data only. */
export interface TangramRound {
  number: number;
}

export const tangram: EngineLogic<TangramConfig, TangramRound> = {
  id: 'tangram',
  version: '1.0.0',
  name: text('Tangram', 'Le tangram', 'التَّانْغْرَام'),
  description: text('Tangram', 'Le tangram', 'التانغرام'),
  schema: zTangramConfig,

  createConfig: ({ catalog, preset }) => zTangramConfig.parse(startingConfig('tangram', catalog, preset)),
  instructions: () => text('Tangram', 'Le tangram', 'التَّانْغْرَام'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
