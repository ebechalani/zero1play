// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zCompareConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type CompareConfig = z.output<typeof zCompareConfig>;

/** Plain data only. */
export interface CompareRound {
  number: number;
}

export const compare: EngineLogic<CompareConfig, CompareRound> = {
  id: 'compare',
  version: '1.0.0',
  name: text('More or less?', 'Plus ou moins ?', 'أَكْثَرُ أَمْ أَقَلّ؟'),
  description: text('More or less?', 'Plus ou moins ?', 'أكثر أم أقل؟'),
  schema: zCompareConfig,

  createConfig: ({ catalog, preset }) => zCompareConfig.parse(startingConfig('compare', catalog, preset)),
  instructions: () => text('More or less?', 'Plus ou moins ?', 'أَكْثَرُ أَمْ أَقَلّ؟'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
