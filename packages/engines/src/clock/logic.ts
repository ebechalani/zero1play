// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zClockConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type ClockConfig = z.output<typeof zClockConfig>;

/** Plain data only. */
export interface ClockRound {
  number: number;
}

export const clock: EngineLogic<ClockConfig, ClockRound> = {
  id: 'clock',
  version: '1.0.0',
  name: text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
  description: text('What time is it?', 'Quelle heure est-il ?', 'كم الساعة؟'),
  schema: zClockConfig,

  createConfig: ({ catalog, preset }) => zClockConfig.parse(startingConfig('clock', catalog, preset)),
  instructions: () => text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
