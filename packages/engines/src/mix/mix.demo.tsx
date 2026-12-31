import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { mix } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background: string) => () => <StageHarness view={view} logic={mix} config={config} background={background} />;

export const Game = demo({}, 'bg-valley');
export const Light = demo({ medium: 'light', levels: { 1: { rounds: 5 } } }, 'bg-valley');
/** The most that a teacher can wish for. */
export const Most = demo({ levels: { 3: { drops: 6, white: true, black: true } } }, 'bg-studio');
