import type { EngineView } from '@zero1/engine-sdk';
import type { PaintConfig, PaintRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<PaintConfig, PaintRound> = { engineId: 'paint', Stage, Worksheet };
