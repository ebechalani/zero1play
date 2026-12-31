import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { trace } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={trace} config={{}} />;
