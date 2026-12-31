import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { columns } from './logic.ts';
import { view } from './view.ts';

const game = (config: object) => () => <StageHarness view={view} logic={columns} config={config} background="bg-kingdom" />;
const TIMES = { mode: 'times', levels: { 2: { digits: 2 }, 3: { digits: 3 } } };

export const Game = game({});
export const Minus = game({ mode: 'minus' });
export const MinusAdd = game({ mode: 'minus', way: 'add' });
export const Times = game(TIMES);
/** Sums that need the most room, or an unusual step. */
export const Own = game({ own: ['502 - 137', '7x8', '9999+9999+9999', '1000 - 1', '45 + 7', '9876 x 9'] });
export const OwnAdd = game({ way: 'add', own: ['502 - 137', '1000 - 1', '100 - 98'] });
