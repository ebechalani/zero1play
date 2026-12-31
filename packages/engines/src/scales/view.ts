import type { EngineView } from '@zero1/engine-sdk';
import type { ScalesConfig, ScalesRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<ScalesConfig, ScalesRound> = { engineId: 'scales', Stage, Worksheet };
