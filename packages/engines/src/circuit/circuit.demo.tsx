import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { Cables } from './Cables.tsx';
import { Body, hasCables, Mark } from './Drawings.tsx';
import { Paints } from './Paints.tsx';
import { circuit } from './logic.ts';
import { CONDUCTORS, INSULATORS, type Kind } from './parts.ts';
import { view } from './view.ts';

const demo = (config: object) => () => <StageHarness view={view} logic={circuit} config={config} background="bg-factory" />;

export const Game = demo({});
export const Gates = demo({ mode: 'gates' });
export const Free = demo({ mode: 'free', levels: { 1: { rounds: 1 }, 2: { rounds: 1 }, 3: { rounds: 1 } } });
/** Always the same task on every level, for the checks in the browser. */
export const Known = demo({ levels: { 1: { rounds: 2, tasks: ['gap'] }, 2: { rounds: 1, tasks: ['switch'] }, 3: { rounds: 1, tasks: ['either'] } } });
export const Turning = demo({ levels: { 2: { rounds: 1, tasks: ['flip'] } } });
export const Doors = demo({ mode: 'gates', levels: { 1: { rounds: 1, doors: ['or'] }, 2: { rounds: 1, doors: ['and'] } } });

const KINDS: Kind[] = ['wire', 'corner', 'tee', 'battery', 'lamp', 'switch', 'push', 'motor', 'buzzer', 'resistor', 'led', ...CONDUCTORS, ...INSULATORS];
/** All parts, still and at work, in every direction. */
export const Parts = () => (
  <div style={{ background: '#2B3078', display: 'grid', gridTemplateColumns: 'repeat(12, 110px)', gap: 6, padding: 10 }}>
    <Paints />
    {KINDS.flatMap((kind, i) =>
      ([0, 1] as const).map((rot) => (
        <svg key={`${kind}${rot}`} viewBox="0 0 100 100" width="110" style={{ overflow: 'visible' }}>
          {hasCables(kind) && <Cables part={{ kind, rot }} tone={i % 2 ? 'blue' : 'orange'} />}
          <Body kind={kind} rot={rot} power={rot} isClosed={rot === 1} isHot={rot === 1} />
          {kind === 'lamp' && <Mark mark={rot} />}
        </svg>
      )),
    )}
  </div>
);
