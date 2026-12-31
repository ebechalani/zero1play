// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zTowerConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type TowerConfig = z.output<typeof zTowerConfig>;

/** Plain data only. */
export interface TowerRound {
  number: number;
}

export const tower: EngineLogic<TowerConfig, TowerRound> = {
  id: 'tower',
  version: '1.0.0',
  name: text('The tower', 'La tour', 'الْبُرْج'),
  description: text('The tower', 'La tour', 'البرج'),
  schema: zTowerConfig,

  createConfig: ({ catalog, preset }) => zTowerConfig.parse(startingConfig('tower', catalog, preset)),
  instructions: () => text('The tower', 'La tour', 'الْبُرْج'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
