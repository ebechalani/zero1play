// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zLabConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type LabConfig = z.output<typeof zLabConfig>;

/** Plain data only. */
export interface LabRound {
  number: number;
}

export const lab: EngineLogic<LabConfig, LabRound> = {
  id: 'lab',
  version: '1.0.0',
  name: text('How does it work?', 'Comment ça marche ?', 'كَيْفَ يَعْمَلُ هٰذَا؟'),
  description: text('How does it work?', 'Comment ça marche ?', 'كيف يعمل هذا؟'),
  schema: zLabConfig,

  createConfig: ({ catalog, preset }) => zLabConfig.parse(startingConfig('lab', catalog, preset)),
  instructions: () => text('How does it work?', 'Comment ça marche ?', 'كَيْفَ يَعْمَلُ هٰذَا؟'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
