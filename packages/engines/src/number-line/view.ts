import type { EngineView } from '@zero1/engine-sdk';
import type { NumberLineConfig, NumberLineRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<NumberLineConfig, NumberLineRound> = { engineId: 'number-line', Stage, Worksheet };
