import type { EngineView } from '@zero1/engine-sdk';
import type { DifferencesConfig, DifferencesRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<DifferencesConfig, DifferencesRound> = { engineId: 'differences', Stage, Worksheet };
