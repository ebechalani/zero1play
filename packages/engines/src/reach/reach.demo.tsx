import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { reach } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object) => () => <StageHarness view={view} logic={reach} config={config} background="bg-kingdom" />;

export const Game = demo({});
export const TwentyFour = demo({ mode: 'twenty-four' });
export const Target = demo({ mode: 'target' });
/** The most that the settings allow. */
export const Full = demo({ mode: 'target', levels: { 1: { way: 'two', arrows: 5, aim: 200 }, 2: { way: 'add', arrows: 5, aim: 200 }, 3: { way: 'reach', arrows: 5, aim: 200 } } });
export const Few = demo({ levels: { 1: { signs: ['minus', 'divided'], stones: 5, upTo: 200 }, 2: { signs: ['times'], stones: 3 }, 3: { signs: ['minus', 'times'], stones: 4 } } });
