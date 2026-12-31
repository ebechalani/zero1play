import { Drawing } from '@zero1/art';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { COIN, CROSS, PICTURES } from './drawings.ts';
import { treasure } from './logic.ts';
import { view } from './view.ts';

const items = ['key', 'star', 'cherry', 'fish', 'ball', 'cat', 'butterfly', 'apple'];
const demo = (config: Record<string, unknown>) => () => <StageHarness view={view} logic={treasure} config={{ items, ...config }} />;

export const Game = demo({});
export const Map = demo({ mode: 'map' });
export const Steps = demo({ mode: 'steps' });
export const Coins = demo({ items: [] });
/** Compass directions on every level. */
export const Compass = demo({ mode: 'map', levels: { 1: { signs: 'compass', legs: 1 }, 2: { signs: 'compass', legs: 2 }, 3: { signs: 'compass', legs: 3 } } });
/** The most that a teacher can ask for. */
export const Biggest = demo({ mode: 'map', levels: { 1: { signs: 'letters', mapCols: 8, mapRows: 6 }, 2: { signs: 'compass', mapCols: 8, mapRows: 6, legs: 4 }, 3: { signs: 'symbols', mapCols: 8, mapRows: 6 } } });
export const LongSteps = demo({ mode: 'steps', levels: { 1: { cards: 'words', mapCols: 8, mapRows: 6, legs: 4 }, 2: { mapCols: 3, mapRows: 3, legs: 4 }, 3: { legs: 4 } } });

export const Drawings = () => (
  <main style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 24, background: '#F3E3BC' }}>
    {[...Object.values(PICTURES), COIN, CROSS].map((svg, i) => <Drawing key={i} svg={svg} style={{ width: 150, height: 150 }} />)}
  </main>
);
