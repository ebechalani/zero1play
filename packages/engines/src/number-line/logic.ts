// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zNumberLineConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type NumberLineConfig = z.output<typeof zNumberLineConfig>;

/** Plain data only. */
export interface NumberLineRound {
  number: number;
}

export const numberLine: EngineLogic<NumberLineConfig, NumberLineRound> = {
  id: 'number-line',
  version: '1.0.0',
  name: text('On the number line', 'Sur la droite des nombres', 'عَلَى خَطِّ الْأَعْدَاد'),
  description: text('On the number line', 'Sur la droite des nombres', 'على خط الأعداد'),
  schema: zNumberLineConfig,

  createConfig: ({ catalog, preset }) => zNumberLineConfig.parse(startingConfig('number-line', catalog, preset)),
  instructions: () => text('On the number line', 'Sur la droite des nombres', 'عَلَى خَطِّ الْأَعْدَاد'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
