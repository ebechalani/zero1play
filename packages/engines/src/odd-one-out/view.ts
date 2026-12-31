import type { EngineView } from '@zero1/engine-sdk';
import type { OddConfig, OddRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<OddConfig, OddRound> = { engineId: 'odd-one-out', Stage, Worksheet };
