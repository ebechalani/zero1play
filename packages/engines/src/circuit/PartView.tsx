// One part with everything that is alive in it: light around a lamp, dots that wander along the
// cables, a fan that turns.
import { memo, type CSSProperties } from 'react';
import { Cables, type Tone } from './Cables.tsx';
import { Blades, Body, hasCables, Mark } from './Drawings.tsx';
import { endsOf, turned, type Part } from './parts.ts';
import type { Reading } from './solver.ts';

/** The current of one lamp at one battery moves the dots by a quarter of a stud in this time. */
const USUAL = { current: 0.286, seconds: 0.42 } as const;
const paceOf = (current: number) => Math.min(1.5, Math.max(0.16, (USUAL.seconds * USUAL.current) / Math.abs(current)));

interface PartViewProps {
  part: Pick<Part, 'kind' | 'rot' | 'mark'>;
  tone: Tone;
  reading?: Reading;
  isClosed?: boolean;
  isHot?: boolean;
  /** The whole board is shown turned, and the part with it. */
  turn?: 0 | 1;
}

export const PartView = memo(function PartView({ part, tone, reading, isClosed = false, isHot = false, turn = 0 }: PartViewProps) {
  const { kind, mark } = part;
  const seen = { kind, rot: turned(part.rot, turn) };
  const { power = 0, flows = [] } = reading ?? {};
  const isLight = kind === 'lamp' || kind === 'led';
  const spin = (
    <g className="ci-spin" data-runs={(kind === 'motor' && power > 0) || undefined} style={{ '--pace': `${(1.1 / Math.sqrt(Math.max(power, 0.05))).toFixed(2)}s`, animationDirection: (flows[0] ?? 0) < 0 ? 'reverse' : 'normal' } as CSSProperties}>
      <Blades />
    </g>
  );
  return (
    <span className="ci-part" data-lit={(isLight && power > 0) || undefined} data-hot={isHot || undefined}>
      {isLight && <i className="ci-halo" data-cherry={kind === 'led' || undefined} style={{ opacity: power === 0 ? 0 : Math.min(1, 0.3 + 0.7 * Math.sqrt(power)), transform: `scale(${(0.55 + 0.5 * Math.min(1.5, Math.sqrt(power))).toFixed(2)})` }} />}
      {hasCables(kind) && (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <Cables part={seen} tone={tone} />
        </svg>
      )}
      {endsOf(seen).map(
        (side, i) =>
          (flows[i] ?? 0) !== 0 && (
            // Into the part or out of it, on the half between its middle and this side.
            <i key={side} className="ci-flow" style={{ transform: `rotate(${side * 90}deg)`, '--pace': `${paceOf(flows[i]).toFixed(3)}s`, '--way': flows[i] > 0 ? 'reverse' : 'normal' } as CSSProperties}>
              <b />
            </i>
          ),
      )}
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <Body {...seen} power={power} isClosed={isClosed} isHot={isHot} spin={spin} />
        {mark !== undefined && <Mark mark={mark} />}
      </svg>
      {isHot && kind === 'battery' && (
        <span className="ci-sweat" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
    </span>
  );
});
