import type { EngineView } from '@zero1/engine-sdk';
import type { CalendarConfig, CalendarRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<CalendarConfig, CalendarRound> = { engineId: 'calendar', Stage };
