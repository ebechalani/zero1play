// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zTrainConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type TrainConfig = z.output<typeof zTrainConfig>;

/** Plain data only. */
export interface TrainRound {
  number: number;
}

export const train: EngineLogic<TrainConfig, TrainRound> = {
  id: 'train',
  version: '1.0.0',
  name: text('Build the train', 'Le petit train', 'لِنُرَكِّبِ الْقِطَار'),
  description: text('Build the train', 'Le petit train', 'لنركب القطار'),
  schema: zTrainConfig,

  createConfig: ({ catalog, preset }) => zTrainConfig.parse(startingConfig('train', catalog, preset)),
  instructions: () => text('Build the train', 'Le petit train', 'لِنُرَكِّبِ الْقِطَار'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
