// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zFamilyConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type FamilyConfig = z.output<typeof zFamilyConfig>;

/** Plain data only. */
export interface FamilyRound {
  number: number;
}

export const family: EngineLogic<FamilyConfig, FamilyRound> = {
  id: 'family',
  version: '1.0.0',
  name: text('The family tree', 'L’arbre de la famille', 'شَجَرَةُ الْعَائِلَة'),
  description: text('The family tree', 'L’arbre de la famille', 'شجرة العائلة'),
  schema: zFamilyConfig,

  createConfig: ({ catalog, preset }) => zFamilyConfig.parse(startingConfig('family', catalog, preset)),
  instructions: () => text('The family tree', 'L’arbre de la famille', 'شَجَرَةُ الْعَائِلَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
