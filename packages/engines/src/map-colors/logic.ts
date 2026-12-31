// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zMapColorsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type MapColorsConfig = z.output<typeof zMapColorsConfig>;

/** Plain data only. */
export interface MapColorsRound {
  number: number;
}

export const mapColors: EngineLogic<MapColorsConfig, MapColorsRound> = {
  id: 'map-colors',
  version: '1.0.0',
  name: text('Colour the map', 'Colorie la carte', 'لِنُلَوِّنِ الْخَرِيطَة'),
  description: text('Colour the map', 'Colorie la carte', 'لنلون الخريطة'),
  schema: zMapColorsConfig,

  createConfig: ({ catalog, preset }) => zMapColorsConfig.parse(startingConfig('map-colors', catalog, preset)),
  instructions: () => text('Colour the map', 'Colorie la carte', 'لِنُلَوِّنِ الْخَرِيطَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
