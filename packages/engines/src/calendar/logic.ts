// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zCalendarConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type CalendarConfig = z.output<typeof zCalendarConfig>;

/** Plain data only. */
export interface CalendarRound {
  number: number;
}

export const calendar: EngineLogic<CalendarConfig, CalendarRound> = {
  id: 'calendar',
  version: '1.0.0',
  name: text('The calendar', 'Le calendrier', 'التَّقْوِيم'),
  description: text('The calendar', 'Le calendrier', 'التقويم'),
  schema: zCalendarConfig,

  createConfig: ({ catalog, preset }) => zCalendarConfig.parse(startingConfig('calendar', catalog, preset)),
  instructions: () => text('The calendar', 'Le calendrier', 'التَّقْوِيم'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
