import type { EngineView } from '@zero1/engine-sdk';
import type { MancalaConfig, MancalaRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<MancalaConfig, MancalaRound> = { engineId: 'mancala', Stage };
