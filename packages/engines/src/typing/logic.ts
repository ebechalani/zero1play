// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zTypingConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type TypingConfig = z.output<typeof zTypingConfig>;

/** Plain data only. */
export interface TypingRound {
  number: number;
}

export const typing: EngineLogic<TypingConfig, TypingRound> = {
  id: 'typing',
  version: '1.0.0',
  name: text('The keyboard', 'Le clavier', 'لَوْحَةُ الْمَفَاتِيح'),
  description: text('The keyboard', 'Le clavier', 'لوحة المفاتيح'),
  schema: zTypingConfig,

  createConfig: ({ catalog, preset }) => zTypingConfig.parse(startingConfig('typing', catalog, preset)),
  instructions: () => text('The keyboard', 'Le clavier', 'لَوْحَةُ الْمَفَاتِيح'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
