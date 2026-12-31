import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { maze } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background = 'bg-forest') => () => <StageHarness view={view} logic={maze} config={config} resources={['cat', 'apple', 'star', 'fish', 'house']} background={background} />;

/** The mazes of the templates. */
const TURNS = { mode: 'turns', levels: { 1: { cols: 4, rows: 3, items: 0 }, 2: { cols: 6, rows: 4, items: 1 }, 3: { cols: 7, rows: 5, items: 2, loops: 0 } } };
const DARK = { mode: 'dark', levels: { 1: { cols: 5, rows: 4, items: 0 }, 2: { cols: 7, rows: 5, items: 2 }, 3: { cols: 10, rows: 7, items: 3, loops: 2 } } };
export const Game = demo({});
export const Garden = demo({ walls: 'hedge' });
export const Reef = demo({ walls: 'reef' }, 'bg-beach');
export const Blocks = demo({ walls: 'blocks' }, 'bg-classroom');
export const Turns = demo({ ...TURNS, walls: 'blocks' }, 'bg-classroom');
export const Night = demo(DARK, 'bg-space');
/** The pictures of a teacher. */
export const Pictures = demo({ walkerId: 'cat', goalId: 'fish', itemId: 'apple' });
