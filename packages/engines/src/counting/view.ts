import type { EngineView } from '@zero1/engine-sdk';
import type { CountingConfig, CountingRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<CountingConfig, CountingRound> = { engineId: 'counting', Stage, Worksheet };
