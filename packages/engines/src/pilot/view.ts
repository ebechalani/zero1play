import type { EngineView } from '@zero1/engine-sdk';
import type { PilotConfig, PilotRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<PilotConfig, PilotRound> = { engineId: 'pilot', Stage };
