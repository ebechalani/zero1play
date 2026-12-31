// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zMazeConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type MazeConfig = z.output<typeof zMazeConfig>;

/** Plain data only. */
export interface MazeRound {
  number: number;
}

export const maze: EngineLogic<MazeConfig, MazeRound> = {
  id: 'maze',
  version: '1.0.0',
  name: text('The maze', 'Le labyrinthe', 'الْمَتَاهَة'),
  description: text('The maze', 'Le labyrinthe', 'المتاهة'),
  schema: zMazeConfig,

  createConfig: ({ catalog, preset }) => zMazeConfig.parse(startingConfig('maze', catalog, preset)),
  instructions: () => text('The maze', 'Le labyrinthe', 'الْمَتَاهَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
