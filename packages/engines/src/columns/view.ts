import type { EngineView } from '@zero1/engine-sdk';
import type { ColumnsConfig, ColumnsRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<ColumnsConfig, ColumnsRound> = { engineId: 'columns', Stage };
