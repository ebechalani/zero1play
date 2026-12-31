// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zReachConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ReachConfig = z.output<typeof zReachConfig>;

/** Plain data only. */
export interface ReachRound {
  number: number;
}

export const reach: EngineLogic<ReachConfig, ReachRound> = {
  id: 'reach',
  version: '1.0.0',
  name: text('Reach the number', 'Atteins le nombre', 'لِنَصِلْ إِلَى الْعَدَد'),
  description: text('Reach the number', 'Atteins le nombre', 'لنصل إلى العدد'),
  schema: zReachConfig,

  createConfig: ({ catalog, preset }) => zReachConfig.parse(startingConfig('reach', catalog, preset)),
  instructions: () => text('Reach the number', 'Atteins le nombre', 'لِنَصِلْ إِلَى الْعَدَد'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
