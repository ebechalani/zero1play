import type { EngineView } from '@zero1/engine-sdk';
import type { JigsawConfig, JigsawRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<JigsawConfig, JigsawRound> = { engineId: 'jigsaw', Stage };
