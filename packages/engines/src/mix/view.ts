import type { EngineView } from '@zero1/engine-sdk';
import type { MixConfig, MixRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<MixConfig, MixRound> = { engineId: 'mix', Stage, Worksheet };
