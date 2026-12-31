// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zGridPaintConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type GridPaintConfig = z.output<typeof zGridPaintConfig>;

/** Plain data only. */
export interface GridPaintRound {
  number: number;
}

export const gridPaint: EngineLogic<GridPaintConfig, GridPaintRound> = {
  id: 'grid-paint',
  version: '1.0.0',
  name: text('Colour the squares', 'Colorie les cases', 'لِنُلَوِّنِ الْمُرَبَّعَات'),
  description: text('Colour the squares', 'Colorie les cases', 'لنلون المربعات'),
  schema: zGridPaintConfig,

  createConfig: ({ catalog, preset }) => zGridPaintConfig.parse(startingConfig('grid-paint', catalog, preset)),
  instructions: () => text('Colour the squares', 'Colorie les cases', 'لِنُلَوِّنِ الْمُرَبَّعَات'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
