import type { EngineView } from '@zero1/engine-sdk';
import type { LineUpConfig, LineUpRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<LineUpConfig, LineUpRound> = { engineId: 'line-up', Stage };
