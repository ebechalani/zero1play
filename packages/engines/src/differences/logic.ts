// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zDifferencesConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type DifferencesConfig = z.output<typeof zDifferencesConfig>;

/** Plain data only. */
export interface DifferencesRound {
  number: number;
}

export const differences: EngineLogic<DifferencesConfig, DifferencesRound> = {
  id: 'differences',
  version: '1.0.0',
  name: text('Spot the difference', 'Le jeu des différences', 'لِنَجِدِ الْفُرُوق'),
  description: text('Spot the difference', 'Le jeu des différences', 'لنجد الفروق'),
  schema: zDifferencesConfig,

  createConfig: ({ catalog, preset }) => zDifferencesConfig.parse(startingConfig('differences', catalog, preset)),
  instructions: () => text('Spot the difference', 'Le jeu des différences', 'لِنَجِدِ الْفُرُوق'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
