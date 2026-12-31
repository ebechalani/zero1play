import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { football } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={football} config={{}} background="bg-games" />;
/** One shoots, the other one moves the keeper. */
export const ForTwo = () => <StageHarness view={view} logic={football} config={{ keeper: 'child' }} background="bg-games" />;
