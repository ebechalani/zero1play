// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zChessConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ChessConfig = z.output<typeof zChessConfig>;

/** Plain data only. */
export interface ChessRound {
  number: number;
}

export const chess: EngineLogic<ChessConfig, ChessRound> = {
  id: 'chess',
  version: '1.0.0',
  name: text('Chess', 'Les échecs', 'الشِّطْرَنْج'),
  description: text('Chess', 'Les échecs', 'الشطرنج'),
  schema: zChessConfig,

  createConfig: ({ catalog, preset }) => zChessConfig.parse(startingConfig('chess', catalog, preset)),
  instructions: () => text('Chess', 'Les échecs', 'الشِّطْرَنْج'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
