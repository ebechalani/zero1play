// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zLettersConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type LettersConfig = z.output<typeof zLettersConfig>;

/** Plain data only. */
export interface LettersRound {
  number: number;
}

export const letters: EngineLogic<LettersConfig, LettersRound> = {
  id: 'letters',
  version: '1.0.0',
  name: text('Play with letters', 'Joue avec les lettres', 'لِنَلْعَبْ بِالْحُرُوف'),
  description: text('Play with letters', 'Joue avec les lettres', 'لنلعب بالحروف'),
  schema: zLettersConfig,

  createConfig: ({ catalog, preset }) => zLettersConfig.parse(startingConfig('letters', catalog, preset)),
  instructions: () => text('Play with letters', 'Joue avec les lettres', 'لِنَلْعَبْ بِالْحُرُوف'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
