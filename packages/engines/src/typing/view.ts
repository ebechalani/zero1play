import type { EngineView } from '@zero1/engine-sdk';
import type { TypingConfig, TypingRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<TypingConfig, TypingRound> = { engineId: 'typing', Stage, Worksheet };
