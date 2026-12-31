// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zWhereConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type WhereConfig = z.output<typeof zWhereConfig>;

/** Plain data only. */
export interface WhereRound {
  number: number;
}

export const where: EngineLogic<WhereConfig, WhereRound> = {
  id: 'where',
  version: '1.0.0',
  name: text('Where is it?', 'Où est-ce ?', 'أَيْنَ هُوَ؟'),
  description: text('Where is it?', 'Où est-ce ?', 'أين هو؟'),
  schema: zWhereConfig,

  createConfig: ({ catalog, preset }) => zWhereConfig.parse(startingConfig('where', catalog, preset)),
  instructions: () => text('Where is it?', 'Où est-ce ?', 'أَيْنَ هُوَ؟'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
