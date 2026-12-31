// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zDotsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type DotsConfig = z.output<typeof zDotsConfig>;

/** Plain data only. */
export interface DotsRound {
  number: number;
}

export const dots: EngineLogic<DotsConfig, DotsRound> = {
  id: 'dots',
  version: '1.0.0',
  name: text('Join the dots', 'Relie les points', 'لِنَصِلْ بَيْنَ النِّقَاط'),
  description: text('Join the dots', 'Relie les points', 'لنصل بين النقاط'),
  schema: zDotsConfig,

  createConfig: ({ catalog, preset }) => zDotsConfig.parse(startingConfig('dots', catalog, preset)),
  instructions: () => text('Join the dots', 'Relie les points', 'لِنَصِلْ بَيْنَ النِّقَاط'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
