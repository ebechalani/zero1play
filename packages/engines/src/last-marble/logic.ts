// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zLastMarbleConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type LastMarbleConfig = z.output<typeof zLastMarbleConfig>;

/** Plain data only. */
export interface LastMarbleRound {
  number: number;
}

export const lastMarble: EngineLogic<LastMarbleConfig, LastMarbleRound> = {
  id: 'last-marble',
  version: '1.0.0',
  name: text('The last marble', 'La dernière bille', 'الْكُلَّةُ الْأَخِيرَة'),
  description: text('The last marble', 'La dernière bille', 'الكلة الأخيرة'),
  schema: zLastMarbleConfig,

  createConfig: ({ catalog, preset }) => zLastMarbleConfig.parse(startingConfig('last-marble', catalog, preset)),
  instructions: () => text('The last marble', 'La dernière bille', 'الْكُلَّةُ الْأَخِيرَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
