import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { music } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={music} config={{}} />;
