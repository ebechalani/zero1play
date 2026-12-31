// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zNumberHuntConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type NumberHuntConfig = z.output<typeof zNumberHuntConfig>;

/** Plain data only. */
export interface NumberHuntRound {
  number: number;
}

export const numberHunt: EngineLogic<NumberHuntConfig, NumberHuntRound> = {
  id: 'number-hunt',
  version: '1.0.0',
  name: text('Number hunt', 'Chasse aux nombres', 'صَيْدُ الْأَعْدَاد'),
  description: text('Number hunt', 'Chasse aux nombres', 'صيد الأعداد'),
  schema: zNumberHuntConfig,

  createConfig: ({ catalog, preset }) => zNumberHuntConfig.parse(startingConfig('number-hunt', catalog, preset)),
  instructions: () => text('Number hunt', 'Chasse aux nombres', 'صَيْدُ الْأَعْدَاد'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
