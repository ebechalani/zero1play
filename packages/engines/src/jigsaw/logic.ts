// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zJigsawConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type JigsawConfig = z.output<typeof zJigsawConfig>;

/** Plain data only. */
export interface JigsawRound {
  number: number;
}

export const jigsaw: EngineLogic<JigsawConfig, JigsawRound> = {
  id: 'jigsaw',
  version: '1.0.0',
  name: text('Jigsaw puzzle', 'Le puzzle', 'تَرْكِيبُ الصُّورَة'),
  description: text('Jigsaw puzzle', 'Le puzzle', 'تركيب الصورة'),
  schema: zJigsawConfig,

  createConfig: ({ catalog, preset }) => zJigsawConfig.parse(startingConfig('jigsaw', catalog, preset)),
  instructions: () => text('Jigsaw puzzle', 'Le puzzle', 'تَرْكِيبُ الصُّورَة'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
