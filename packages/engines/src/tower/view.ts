import type { EngineView } from '@zero1/engine-sdk';
import type { TowerConfig, TowerRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<TowerConfig, TowerRound> = { engineId: 'tower', Stage };
