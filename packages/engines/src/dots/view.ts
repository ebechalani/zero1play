import type { EngineView } from '@zero1/engine-sdk';
import type { DotsConfig, DotsRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<DotsConfig, DotsRound> = { engineId: 'dots', Stage, Worksheet };
