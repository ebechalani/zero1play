import type { EngineView } from '@zero1/engine-sdk';
import type { LightsConfig, LightsRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<LightsConfig, LightsRound> = { engineId: 'lights', Stage };
