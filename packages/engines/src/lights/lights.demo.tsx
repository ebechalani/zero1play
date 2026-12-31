import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { lights } from './logic.ts';
import { view } from './view.ts';

const everywhere = (settings: object) => ({ 1: settings, 2: settings, 3: settings });
const demo = (config: object) => () => <StageHarness view={view} logic={lights} config={config} background="bg-city" />;

export const Game = demo({});
export const Party = demo({ levels: everywhere({ goal: 'party' }) });
export const Rows = demo({ reach: 'row' });
