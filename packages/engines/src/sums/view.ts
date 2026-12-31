import type { EngineView } from '@zero1/engine-sdk';
import type { SumsConfig, SumsRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<SumsConfig, SumsRound> = { engineId: 'sums', Stage, Worksheet };
