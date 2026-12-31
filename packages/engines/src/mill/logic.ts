// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zMillConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type MillConfig = z.output<typeof zMillConfig>;

/** Plain data only. */
export interface MillRound {
  number: number;
}

export const mill: EngineLogic<MillConfig, MillRound> = {
  id: 'mill',
  version: '1.0.0',
  name: text('The mill', 'Le moulin', 'الطَّاحُونَة'),
  description: text('The mill', 'Le moulin', 'الطاحونة'),
  schema: zMillConfig,

  createConfig: ({ catalog, preset }) => zMillConfig.parse(startingConfig('mill', catalog, preset)),
  instructions: () => text('The mill', 'Le moulin', 'الطَّاحُونَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
