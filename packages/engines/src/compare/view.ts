import type { EngineView } from '@zero1/engine-sdk';
import type { CompareConfig, CompareRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<CompareConfig, CompareRound> = { engineId: 'compare', Stage, Worksheet };
