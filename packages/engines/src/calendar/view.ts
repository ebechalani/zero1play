import type { EngineView } from '@zero1/engine-sdk';
import type { CalendarConfig } from './logic.ts';
import type { CalendarRound } from './rounds.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<CalendarConfig, CalendarRound> = { engineId: 'calendar', Stage, Worksheet };
