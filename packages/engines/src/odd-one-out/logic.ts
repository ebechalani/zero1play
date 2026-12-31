// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zOddOneOutConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type OddOneOutConfig = z.output<typeof zOddOneOutConfig>;

/** Plain data only. */
export interface OddOneOutRound {
  number: number;
}

export const oddOneOut: EngineLogic<OddOneOutConfig, OddOneOutRound> = {
  id: 'odd-one-out',
  version: '1.0.0',
  name: text('Odd one out', 'Trouve l’intrus', 'الصُّورَةُ الْمُخْتَلِفَة'),
  description: text('Odd one out', 'Trouve l’intrus', 'الصورة المختلفة'),
  schema: zOddOneOutConfig,

  createConfig: ({ catalog, preset }) => zOddOneOutConfig.parse(startingConfig('odd-one-out', catalog, preset)),
  instructions: () => text('Odd one out', 'Trouve l’intrus', 'الصُّورَةُ الْمُخْتَلِفَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
