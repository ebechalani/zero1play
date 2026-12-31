import type { EngineView } from '@zero1/engine-sdk';
import type { MazeConfig, MazeRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<MazeConfig, MazeRound> = { engineId: 'maze', Stage, Worksheet };
