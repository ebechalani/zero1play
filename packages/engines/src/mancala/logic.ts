// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zMancalaConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type MancalaConfig = z.output<typeof zMancalaConfig>;

/** Plain data only. */
export interface MancalaRound {
  number: number;
}

export const mancala: EngineLogic<MancalaConfig, MancalaRound> = {
  id: 'mancala',
  version: '1.0.0',
  name: text('Mancala', 'L’awalé', 'الْمَنْقَلَة'),
  description: text('Mancala', 'L’awalé', 'المنقلة'),
  schema: zMancalaConfig,

  createConfig: ({ catalog, preset }) => zMancalaConfig.parse(startingConfig('mancala', catalog, preset)),
  instructions: () => text('Mancala', 'L’awalé', 'الْمَنْقَلَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
