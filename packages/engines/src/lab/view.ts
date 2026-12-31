import type { EngineView } from '@zero1/engine-sdk';
import type { LabConfig, LabRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<LabConfig, LabRound> = { engineId: 'lab', Stage };
