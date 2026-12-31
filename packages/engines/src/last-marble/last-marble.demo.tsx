import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { lastMarble } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={lastMarble} config={{}} background="bg-forest" />;
export const Golden = () => <StageHarness view={view} logic={lastMarble} config={{ last: 'wins' }} background="bg-forest" />;
export const Heaps = () => <StageHarness view={view} logic={lastMarble} config={{ mode: 'heaps' }} background="bg-forest" />;
