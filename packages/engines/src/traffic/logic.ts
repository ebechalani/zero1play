// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zTrafficConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type TrafficConfig = z.output<typeof zTrafficConfig>;

/** Plain data only. */
export interface TrafficRound {
  number: number;
}

export const traffic: EngineLogic<TrafficConfig, TrafficRound> = {
  id: 'traffic',
  version: '1.0.0',
  name: text('Traffic jam', 'L’embouteillage', 'زَحْمَةُ السَّيْر'),
  description: text('Traffic jam', 'L’embouteillage', 'زحمة السير'),
  schema: zTrafficConfig,

  createConfig: ({ catalog, preset }) => zTrafficConfig.parse(startingConfig('traffic', catalog, preset)),
  instructions: () => text('Traffic jam', 'L’embouteillage', 'زَحْمَةُ السَّيْر'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
