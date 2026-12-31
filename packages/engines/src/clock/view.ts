import type { EngineView } from '@zero1/engine-sdk';
import type { ClockConfig } from './logic.ts';
import type { ClockRound } from './rounds.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<ClockConfig, ClockRound> = { engineId: 'clock', Stage, Worksheet };
