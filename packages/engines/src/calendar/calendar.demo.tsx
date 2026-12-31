import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { calendar } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background = 'bg-city') => () => <StageHarness view={view} logic={calendar} config={config} background={background} />;
const everywhere = (level: object) => ({ levels: { 1: level, 2: level, 3: level } });

export const Game = demo({});
export const Count = demo({ mode: 'count' });
export const Year = demo({ mode: 'year' });
export const Weekday = demo(everywhere({ find: ['weekday'] }));
export const Far = demo(everywhere({ find: ['far'], turns: 1 }));
export const Until = demo({ mode: 'count', ...everywhere({ count: ['until'], across: true, most: 12 }) });
export const Months = demo({ mode: 'year', ...everywhere({ year: ['months'], gaps: 11 }) });
export const Steps = demo({ mode: 'year', ...everywhere({ year: ['month-steps'], most: 9, rounds: 1 }) });
export const Sunday = demo({ firstDay: 'sunday', monthNames: 'other', feasts: ['21/3 Class party', '4/7 حفلة الصف', '29/2 Leap day'] });
export const Feasts = demo({ mode: 'count', firstDay: 'sunday', monthNames: 'other', feasts: ['21/3 Class party', '4/7 حفلة الصف', '29/2 Leap day'] });
