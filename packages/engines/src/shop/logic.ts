// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zShopConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ShopConfig = z.output<typeof zShopConfig>;

/** Plain data only. */
export interface ShopRound {
  number: number;
}

export const shop: EngineLogic<ShopConfig, ShopRound> = {
  id: 'shop',
  version: '1.0.0',
  name: text('The shop', 'Le magasin', 'الدُّكَّان'),
  description: text('The shop', 'Le magasin', 'الدكان'),
  schema: zShopConfig,

  createConfig: ({ catalog, preset }) => zShopConfig.parse(startingConfig('shop', catalog, preset)),
  instructions: () => text('The shop', 'Le magasin', 'الدُّكَّان'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
