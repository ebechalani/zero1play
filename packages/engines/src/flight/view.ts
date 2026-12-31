import type { EngineView } from '@zero1/engine-sdk';
import type { FlightConfig, FlightRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<FlightConfig, FlightRound> = { engineId: 'flight', Stage };
