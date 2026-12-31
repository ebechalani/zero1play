import type { EngineView } from '@zero1/engine-sdk';
import type { FamilyConfig, FamilyRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<FamilyConfig, FamilyRound> = { engineId: 'family', Stage, Worksheet };
