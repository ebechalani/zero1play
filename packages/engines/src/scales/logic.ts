// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zScalesConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ScalesConfig = z.output<typeof zScalesConfig>;

/** Plain data only. */
export interface ScalesRound {
  number: number;
}

export const scales: EngineLogic<ScalesConfig, ScalesRound> = {
  id: 'scales',
  version: '1.0.0',
  name: text('The scales', 'La balance', 'الْمِيزَان'),
  description: text('The scales', 'La balance', 'الميزان'),
  schema: zScalesConfig,

  createConfig: ({ catalog, preset }) => zScalesConfig.parse(startingConfig('scales', catalog, preset)),
  instructions: () => text('The scales', 'La balance', 'الْمِيزَان'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
