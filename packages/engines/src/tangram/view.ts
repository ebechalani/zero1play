import type { EngineView } from '@zero1/engine-sdk';
import type { TangramConfig, TangramRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<TangramConfig, TangramRound> = { engineId: 'tangram', Stage, Worksheet };
