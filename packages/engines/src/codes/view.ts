import type { EngineView } from '@zero1/engine-sdk';
import type { CodesConfig, CodesRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<CodesConfig, CodesRound> = { engineId: 'codes', Stage, Worksheet };
