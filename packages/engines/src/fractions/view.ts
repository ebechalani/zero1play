import type { EngineView } from '@zero1/engine-sdk';
import type { FractionsConfig, FractionsRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<FractionsConfig, FractionsRound> = { engineId: 'fractions', Stage, Worksheet };
