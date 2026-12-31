import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { numberLine } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background = 'bg-kingdom') => () => <StageHarness view={view} logic={numberLine} config={config} background={background} />;
const everywhere = (level: object) => ({ levels: { 1: level, 2: level, 3: level } });

export const Game = demo({});
export const Read = demo({ mode: 'read' });
export const Place = demo({ mode: 'place' });
export const Jump = demo({ mode: 'jump' }, 'bg-beach');
export const Pictures = demo({ mode: 'jump', items: ['fish', 'star', 'strawberry'] });
export const Tenths = demo({ mode: 'read', tenths: true });
export const PlaceTenths = demo({ mode: 'place', tenths: true });
export const Typed = demo({ mode: 'read', ...everywhere({ answer: 'type' }) });
export const Marks = demo({ mode: 'place', ...everywhere({ open: false }) });
export const Hundred = demo({ ...everywhere({ max: 102, houses: 5, gaps: 2, answer: 'type' }) });
