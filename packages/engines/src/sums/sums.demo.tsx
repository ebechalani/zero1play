import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { sums } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background: string) => () => <StageHarness view={view} logic={sums} config={config} background={background} />;

export const Game = demo({}, 'bg-kingdom');
export const Minus = demo({ signs: ['minus'] }, 'bg-kingdom');
export const Times = demo({ signs: ['times'] }, 'bg-kingdom');
export const Divided = demo({ signs: ['divided'] }, 'bg-kingdom');
export const Mixed = demo({ signs: ['plus', 'minus', 'times', 'divided'], best: true, levels: { 1: { sums: 5, flights: 3 }, 2: { sums: 20 } } }, 'bg-kingdom');
export const Ten = demo({ mode: 'ten' }, 'bg-kingdom');
export const Hat = demo({ mode: 'hat', items: ['duck', 'apple', 'butterfly', 'strawberry', 'fish'] }, 'bg-kingdom');
export const Stars = demo({ mode: 'hat' }, 'bg-kingdom');
