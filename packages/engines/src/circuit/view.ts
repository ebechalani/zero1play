import type { EngineView } from '@zero1/engine-sdk';
import type { CircuitConfig, CircuitRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<CircuitConfig, CircuitRound> = { engineId: 'circuit', Stage, Worksheet };
