import type { EngineView } from '@zero1/engine-sdk';
import type { SudokuConfig, SudokuRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<SudokuConfig, SudokuRound> = { engineId: 'sudoku', Stage, Worksheet };
