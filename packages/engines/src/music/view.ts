import type { EngineView } from '@zero1/engine-sdk';
import type { MusicConfig, MusicRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<MusicConfig, MusicRound> = { engineId: 'music', Stage, Worksheet };
