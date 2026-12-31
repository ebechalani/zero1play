import type { EngineView } from '@zero1/engine-sdk';
import type { NumberHuntConfig, NumberHuntRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<NumberHuntConfig, NumberHuntRound> = { engineId: 'number-hunt', Stage };
