// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zPointerConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type PointerConfig = z.output<typeof zPointerConfig>;

/** Plain data only. */
export interface PointerRound {
  number: number;
}

export const pointer: EngineLogic<PointerConfig, PointerRound> = {
  id: 'pointer',
  version: '1.0.0',
  name: text('Touch and click', 'Touche et clique', 'لِنَلْمِسْ وَنَنْقُرْ'),
  description: text('Touch and click', 'Touche et clique', 'لنلمس وننقر'),
  schema: zPointerConfig,

  createConfig: ({ catalog, preset }) => zPointerConfig.parse(startingConfig('pointer', catalog, preset)),
  instructions: () => text('Touch and click', 'Touche et clique', 'لِنَلْمِسْ وَنَنْقُرْ'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
