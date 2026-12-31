import type { EngineView } from '@zero1/engine-sdk';
import type { BalanceConfig, BalanceRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<BalanceConfig, BalanceRound> = { engineId: 'balance', Stage };
