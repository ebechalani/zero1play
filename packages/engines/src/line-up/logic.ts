// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zLineUpConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type LineUpConfig = z.output<typeof zLineUpConfig>;

/** Plain data only. */
export interface LineUpRound {
  number: number;
}

export const lineUp: EngineLogic<LineUpConfig, LineUpRound> = {
  id: 'line-up',
  version: '1.0.0',
  name: text('Line them up', 'Aligne les pions', 'لِنَصُفَّ الْقِطَع'),
  description: text('Line them up', 'Aligne les pions', 'لنصف القطع'),
  schema: zLineUpConfig,

  createConfig: ({ catalog, preset }) => zLineUpConfig.parse(startingConfig('line-up', catalog, preset)),
  instructions: () => text('Line them up', 'Aligne les pions', 'لِنَصُفَّ الْقِطَع'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
