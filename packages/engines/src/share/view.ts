import type { EngineView } from '@zero1/engine-sdk';
import type { ShareConfig, ShareRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<ShareConfig, ShareRound> = { engineId: 'share', Stage };
