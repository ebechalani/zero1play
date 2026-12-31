import type { EngineView } from '@zero1/engine-sdk';
import type { LettersConfig, LettersRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<LettersConfig, LettersRound> = { engineId: 'letters', Stage, Worksheet };
