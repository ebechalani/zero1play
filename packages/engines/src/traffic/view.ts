import type { EngineView } from '@zero1/engine-sdk';
import type { TrafficConfig, TrafficRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<TrafficConfig, TrafficRound> = { engineId: 'traffic', Stage };
