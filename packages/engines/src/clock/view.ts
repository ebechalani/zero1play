import type { EngineView } from '@zero1/engine-sdk';
import type { ClockConfig, ClockRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<ClockConfig, ClockRound> = { engineId: 'clock', Stage };
