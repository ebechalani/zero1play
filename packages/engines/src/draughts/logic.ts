// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zDraughtsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type DraughtsConfig = z.output<typeof zDraughtsConfig>;

/** Plain data only. */
export interface DraughtsRound {
  number: number;
}

export const draughts: EngineLogic<DraughtsConfig, DraughtsRound> = {
  id: 'draughts',
  version: '1.0.0',
  name: text('Draughts', 'Le jeu de dames', 'الدَّامَة'),
  description: text('Draughts', 'Le jeu de dames', 'الدامة'),
  schema: zDraughtsConfig,

  createConfig: ({ catalog, preset }) => zDraughtsConfig.parse(startingConfig('draughts', catalog, preset)),
  instructions: () => text('Draughts', 'Le jeu de dames', 'الدَّامَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
