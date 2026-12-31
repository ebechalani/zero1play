// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zShareConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ShareConfig = z.output<typeof zShareConfig>;

/** Plain data only. */
export interface ShareRound {
  number: number;
}

export const share: EngineLogic<ShareConfig, ShareRound> = {
  id: 'share',
  version: '1.0.0',
  name: text('Share fairly', 'Partage équitable', 'لِنَتَقَاسَمْ بِالتَّسَاوِي'),
  description: text('Share fairly', 'Partage équitable', 'لنتقاسم بالتساوي'),
  schema: zShareConfig,

  createConfig: ({ catalog, preset }) => zShareConfig.parse(startingConfig('share', catalog, preset)),
  instructions: () => text('Share fairly', 'Partage équitable', 'لِنَتَقَاسَمْ بِالتَّسَاوِي'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
