import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { mapColors } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background: string) => () => <StageHarness view={view} logic={mapColors} config={config} background={background} />;
export const Game = demo({}, 'bg-beach');
export const Lamps = demo({ form: 'net' }, 'bg-forest');
