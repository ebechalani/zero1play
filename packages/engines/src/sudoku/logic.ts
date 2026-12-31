// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zSudokuConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type SudokuConfig = z.output<typeof zSudokuConfig>;

/** Plain data only. */
export interface SudokuRound {
  number: number;
}

export const sudoku: EngineLogic<SudokuConfig, SudokuRound> = {
  id: 'sudoku',
  version: '1.0.0',
  name: text('Sudoku', 'Le sudoku', 'السُّودُوكُو'),
  description: text('Sudoku', 'Le sudoku', 'السودوكو'),
  schema: zSudokuConfig,

  createConfig: ({ catalog, preset }) => zSudokuConfig.parse(startingConfig('sudoku', catalog, preset)),
  instructions: () => text('Sudoku', 'Le sudoku', 'السُّودُوكُو'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
