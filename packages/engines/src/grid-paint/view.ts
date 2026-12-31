import type { EngineView } from '@zero1/engine-sdk';
import type { GridPaintConfig, GridPaintRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<GridPaintConfig, GridPaintRound> = { engineId: 'grid-paint', Stage, Worksheet };
