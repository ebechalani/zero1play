import type { EngineView } from '@zero1/engine-sdk';
import type { GardenRound, NumberHuntConfig } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<NumberHuntConfig, GardenRound> = { engineId: 'number-hunt', Stage, Worksheet };
