import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { compare } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background = 'bg-kingdom') => () => <StageHarness view={view} logic={compare} config={config} background={background} />;
const everywhere = (level: object) => ({ levels: { 1: level, 2: level, 3: level } });
const items = ['duck', 'elephant', 'strawberry', 'bee', 'cow', 'fish', 'ladybug', 'apple'];

export const Game = demo({ items });
export const Balls = demo({});
export const Sign = demo({ mode: 'sign' });
export const Sums = demo({ mode: 'sign', ...everywhere({ kinds: ['sums'] }) });
export const Decimals = demo({ mode: 'sign', ...everywhere({ kinds: ['decimals'] }) });
export const Twenty = demo({ mode: 'sign', ...everywhere({ max: 20 }) });
export const Even = demo({ mode: 'even', items });
export const EvenTwenty = demo({ mode: 'even', items, ...everywhere({ max: 20, numbers: 8 }) });
export const EvenBalls = demo({ mode: 'even' });
