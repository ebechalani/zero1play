import type { EngineView } from '@zero1/engine-sdk';
import type { TraceConfig, TraceRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<TraceConfig, TraceRound> = { engineId: 'trace', Stage, Worksheet };
