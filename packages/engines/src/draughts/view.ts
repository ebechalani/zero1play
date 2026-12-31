import type { EngineView } from '@zero1/engine-sdk';
import type { DraughtsConfig, DraughtsRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<DraughtsConfig, DraughtsRound> = { engineId: 'draughts', Stage, Worksheet };
