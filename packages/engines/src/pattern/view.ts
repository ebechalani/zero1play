import type { EngineView } from '@zero1/engine-sdk';
import type { PatternConfig, PatternRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<PatternConfig, PatternRound> = { engineId: 'pattern', Stage, Worksheet };
