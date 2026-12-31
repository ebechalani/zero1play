// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zLightsConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type LightsConfig = z.output<typeof zLightsConfig>;

/** Plain data only. */
export interface LightsRound {
  number: number;
}

export const lights: EngineLogic<LightsConfig, LightsRound> = {
  id: 'lights',
  version: '1.0.0',
  name: text('Lights out', 'Éteins les lumières', 'لِنُطْفِئِ الْأَضْوَاء'),
  description: text('Lights out', 'Éteins les lumières', 'لنطفئ الأضواء'),
  schema: zLightsConfig,

  createConfig: ({ catalog, preset }) => zLightsConfig.parse(startingConfig('lights', catalog, preset)),
  instructions: () => text('Lights out', 'Éteins les lumières', 'لِنُطْفِئِ الْأَضْوَاء'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
