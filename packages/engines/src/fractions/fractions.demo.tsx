import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { fractions } from './logic.ts';
import { view } from './view.ts';

const game = (config: object) => () => <StageHarness view={view} logic={fractions} config={config} background="bg-kingdom" />;

export const Game = game({ mode: 'make' });
export const Name = game({ mode: 'name' });
export const Same = game({ mode: 'same' });
export const Tenths = game({ mode: 'tenths' });
export const Plus = game({ mode: 'tenths-plus' });
export const Minus = game({ mode: 'tenths-minus' });
export const Both = game({ mode: 'tenths-both' });
/** One thing only, to look at it with every number of parts. */
export const Cakes = game({ mode: 'make', looks: ['cake'] });
export const Bars = game({ mode: 'make', looks: ['chocolate'] });
export const Windows = game({ mode: 'make', looks: ['window'] });
export const Flowers = game({ mode: 'make', looks: ['flower'] });
