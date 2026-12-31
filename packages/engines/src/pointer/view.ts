import type { EngineView } from '@zero1/engine-sdk';
import type { PointerConfig, PointerRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<PointerConfig, PointerRound> = { engineId: 'pointer', Stage };
