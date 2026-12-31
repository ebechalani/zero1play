import type { EngineView } from '@zero1/engine-sdk';
import type { OddOneOutConfig, OddOneOutRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<OddOneOutConfig, OddOneOutRound> = { engineId: 'odd-one-out', Stage };
