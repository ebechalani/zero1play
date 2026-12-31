// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zTraceConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type TraceConfig = z.output<typeof zTraceConfig>;

/** Plain data only. */
export interface TraceRound {
  number: number;
}

export const trace: EngineLogic<TraceConfig, TraceRound> = {
  id: 'trace',
  version: '1.0.0',
  name: text('Trace the line', 'Suis le tracé', 'لِنَتْبَعِ الْخَطّ'),
  description: text('Trace the line', 'Suis le tracé', 'لنتبع الخط'),
  schema: zTraceConfig,

  createConfig: ({ catalog, preset }) => zTraceConfig.parse(startingConfig('trace', catalog, preset)),
  instructions: () => text('Trace the line', 'Suis le tracé', 'لِنَتْبَعِ الْخَطّ'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
