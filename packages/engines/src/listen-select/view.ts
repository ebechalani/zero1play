import type { EngineView } from '@zero1/engine-sdk';
import type { ListenConfig, ListenRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<ListenConfig, ListenRound> = { engineId: 'listen-select', Stage, Worksheet };
