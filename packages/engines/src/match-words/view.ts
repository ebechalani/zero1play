import type { EngineView } from '@zero1/engine-sdk';
import type { WordsConfig, WordsRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<WordsConfig, WordsRound> = { engineId: 'match-words', Stage, Worksheet };
