import type { EngineView } from '@zero1/engine-sdk';
import type { MemoryConfig, MemoryRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<MemoryConfig, MemoryRound> = { engineId: 'memory', Stage, Worksheet };
