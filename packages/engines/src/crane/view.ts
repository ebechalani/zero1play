import type { EngineView } from '@zero1/engine-sdk';
import type { CraneConfig, CraneRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<CraneConfig, CraneRound> = { engineId: 'crane', Stage };
