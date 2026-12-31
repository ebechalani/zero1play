import type { EngineView } from '@zero1/engine-sdk';
import type { ReachConfig, ReachRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<ReachConfig, ReachRound> = { engineId: 'reach', Stage, Worksheet };
