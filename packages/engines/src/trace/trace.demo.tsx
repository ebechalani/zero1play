import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { trace } from './logic.ts';
import { view } from './view.ts';

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
/** `&signs=star,house` shows these and in this order. */
const signs = query.get('signs')?.split(',');

const ITEMS = ['bee', 'flower', 'snail', 'house', 'boat', 'fish', 'rocket', 'star', 'rabbit', 'carrot', 'apple', 'ball', 'cat', 'car', 'moon', 'sun', 'duck', 'lion', 'elephant'];
const LOOK_LEFT = ['bee', 'snail', 'rabbit'];

export const Game = () => <StageHarness view={view} logic={trace} config={{ mode: 'letters', items: ITEMS, ...(query.get('lang') === 'ar' ? { arabic: signs } : { latin: signs }) }} />;
export const Capitals = () => <StageHarness view={view} logic={trace} config={{ mode: 'letters', letterCase: 'capitals', items: ITEMS, latin: signs }} />;
export const Digits = () => <StageHarness view={view} logic={trace} config={{ mode: 'digits', digits: signs }} />;
export const Shapes = () => <StageHarness view={view} logic={trace} config={{ mode: 'shapes', shapes: signs }} />;
export const Lines = () => <StageHarness view={view} logic={trace} background="bg-meadow" config={{ mode: 'lines', lines: signs, items: ITEMS.slice(0, 10), lookLeft: LOOK_LEFT }} />;
export const Bare = () => <StageHarness view={view} logic={trace} config={{ mode: 'lines', lines: signs }} />;
