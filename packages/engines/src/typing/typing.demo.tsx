import { DEMO_IDS, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { typing, type TypingMode } from './logic.ts';
import { view } from './view.ts';

const layout = new URLSearchParams(location.search).get('keys') === 'abc' ? 'abc' : 'standard';
const THINGS = DEMO_IDS.filter((id) => !/^(bg|number|letter)-/.test(id));
const game = (mode: TypingMode) => () => <StageHarness view={view} logic={typing} config={{ mode, layout, items: THINGS }} />;

export const Letters = game('letters');
export const Dice = game('dice');
export const Words = game('words');
export const Free = game('free');
export const Write = game('write');
