import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { sudoku } from './logic.ts';
import { view } from './view.ts';

const FRUIT = ['apple', 'banana', 'strawberry', 'grapes', 'pear', 'watermelon', 'pineapple', 'cherry'];

export const Game = () => <StageHarness view={view} logic={sudoku} config={{ items: FRUIT }} background="bg-lab" />;
export const Shapes = () => <StageHarness view={view} logic={sudoku} config={{ signs: 'shapes' }} background="bg-lab" />;
export const Numbers = () => <StageHarness view={view} logic={sudoku} config={{ signs: 'numbers' }} background="bg-lab" />;
export const Cages = () => <StageHarness view={view} logic={sudoku} config={{ cages: true }} background="bg-lab" />;
