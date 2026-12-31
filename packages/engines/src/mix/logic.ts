// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zMixConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type MixConfig = z.output<typeof zMixConfig>;

/** Plain data only. */
export interface MixRound {
  number: number;
}

export const mix: EngineLogic<MixConfig, MixRound> = {
  id: 'mix',
  version: '1.0.0',
  name: text('Mix the colours', 'Mélange les couleurs', 'لِنَمْزُجِ الْأَلْوَان'),
  description: text('Mix the colours', 'Mélange les couleurs', 'لنمزج الألوان'),
  schema: zMixConfig,

  createConfig: ({ catalog, preset }) => zMixConfig.parse(startingConfig('mix', catalog, preset)),
  instructions: () => text('Mix the colours', 'Mélange les couleurs', 'لِنَمْزُجِ الْأَلْوَان'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
