// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zSumsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type SumsConfig = z.output<typeof zSumsConfig>;

/** Plain data only. */
export interface SumsRound {
  number: number;
}

export const sums: EngineLogic<SumsConfig, SumsRound> = {
  id: 'sums',
  version: '1.0.0',
  name: text('Quick sums', 'Calcul mental', 'الْحِسَابُ الذِّهْنِيّ'),
  description: text('Quick sums', 'Calcul mental', 'الحساب الذهني'),
  schema: zSumsConfig,

  createConfig: ({ catalog, preset }) => zSumsConfig.parse(startingConfig('sums', catalog, preset)),
  instructions: () => text('Quick sums', 'Calcul mental', 'الْحِسَابُ الذِّهْنِيّ'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
