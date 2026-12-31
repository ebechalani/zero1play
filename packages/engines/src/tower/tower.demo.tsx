import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { tower, type TowerRound } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={tower} config={{}} background="bg-lab" />;
export const Moving = () => <StageHarness view={view} logic={tower} config={{ mode: 'moving' }} background="bg-lab" />;

/** Always the same rounds, for checks in a browser. */
const only = (round: TowerRound) => ({ schema: tower.schema, instructions: tower.instructions, plan: () => [round] });
const three = only({ sticks: [[6, 0], [3], []], goal: [3, 0, 6], home: null, flag: null, best: 2 });
const two = only({ sticks: [[6, 0], [], []], goal: [6, 0], home: 0, flag: 2, best: 3 });
const five = only({ sticks: [[6, 5, 3, 2, 0], [], []], goal: [6, 5, 3, 2, 0], home: 0, flag: 2, best: 31 });
export const Three = () => <StageHarness view={view} logic={three} config={{}} background="bg-lab" />;
export const Two = () => <StageHarness view={view} logic={two} config={{ mode: 'moving' }} background="bg-lab" />;
export const Five = () => <StageHarness view={view} logic={five} config={{ mode: 'moving' }} background="bg-lab" />;
