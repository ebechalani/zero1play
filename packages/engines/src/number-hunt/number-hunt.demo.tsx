import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { numberHunt } from './logic.ts';
import { view } from './view.ts';

const demo = (config: Record<string, unknown>) => () => <StageHarness view={view} logic={numberHunt} config={config} background="bg-kingdom" />;

export const Game = demo({});
export const NotEqual = demo({ rule: 'not-equal' });
export const Multiples = demo({ rule: 'multiples' });
export const Factors = demo({ rule: 'factors' });
export const Primes = demo({ rule: 'primes' });
