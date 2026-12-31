import type { EngineView } from '@zero1/engine-sdk';
import type { ChessConfig, ChessRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<ChessConfig, ChessRound> = { engineId: 'chess', Stage, Worksheet };
