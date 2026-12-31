import type { EngineView } from '@zero1/engine-sdk';
import type { WhereConfig, WhereRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<WhereConfig, WhereRound> = { engineId: 'where', Stage, Worksheet };
