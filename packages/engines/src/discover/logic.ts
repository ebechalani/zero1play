// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zDiscoverConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type DiscoverConfig = z.output<typeof zDiscoverConfig>;

/** Plain data only. */
export interface DiscoverRound {
  number: number;
}

export const discover: EngineLogic<DiscoverConfig, DiscoverRound> = {
  id: 'discover',
  version: '1.0.0',
  name: text('Discover', 'Découvre', 'لِنَكْتَشِفْ'),
  description: text('Discover', 'Découvre', 'لنكتشف'),
  schema: zDiscoverConfig,

  createConfig: ({ catalog, preset }) => zDiscoverConfig.parse(startingConfig('discover', catalog, preset)),
  instructions: () => text('Discover', 'Découvre', 'لِنَكْتَشِفْ'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
