import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { flight } from './logic.ts';
import { view } from './view.ts';

const demo = (config: Record<string, unknown>) => () => <StageHarness view={view} logic={flight} config={config} background="bg-valley" />;

export const Game = demo({});
export const Numbers = demo({ mode: 'numbers' });
export const Steps = demo({ mode: 'steps' });
export const Table = demo({ mode: 'steps', table: 7 });
/** As much as a teacher can ask for. */
const most = { flags: 10, clouds: 5, steps: [100], bobs: true };
export const Most = demo({ mode: 'steps', levels: { 1: { ...most, craft: 'balloon' }, 2: most, 3: most } });
