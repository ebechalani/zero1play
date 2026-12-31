import type { EngineView } from '@zero1/engine-sdk';
import type { TreasureConfig, TreasureRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<TreasureConfig, TreasureRound> = { engineId: 'treasure', Stage, Worksheet };
