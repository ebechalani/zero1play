import type { EngineView } from '@zero1/engine-sdk';
import type { MillConfig, MillRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<MillConfig, MillRound> = { engineId: 'mill', Stage };
