import type { CSSProperties } from 'react';
import { draw, Drawing } from '@zero1/art';
import { useScene } from '@zero1/engine-sdk';
import { ARROW, bandAround, wholeString, type StringShape } from './layout.ts';

const knobs = {
  purple: draw('pattern-knob', (a) => a.ball(64, 64, 60, 60, 'purple'), 128, 128),
  turquoise: draw('pattern-knob-light', (a) => a.ball(64, 64, 60, 60, 'turquoise'), 128, 128),
};
const tips = {
  purple: draw('pattern-tip', (a) => a.pill(4, 24, 184, 80, 'purple'), 192, 128),
  turquoise: draw('pattern-tip-light', (a) => a.pill(4, 24, 184, 80, 'turquoise'), 192, 128),
};

/** From lower to upper. */
const STRANDS = ['shadow', 'edge', 'core', 'braid'] as const;

interface CordProps {
  shape: StringShape;
  bead: number;
}

/** The string itself. It begins with a Zero and ends with a One, and small beads in between show the way. */
export function Cord({ shape, bead }: CordProps) {
  const paint = useScene().dark ? 'turquoise' : 'purple';
  const { width, height, start, end, joints } = shape;
  const path = wholeString(shape);
  const [knob, tip, joint] = [bead * 0.3, bead * 0.32, bead * 0.24];
  return (
    <div className="z1-paint pattern-cord" data-paint={paint} style={{ '--thick': `${Math.min(14, Math.max(5, bead * 0.085))}px` } as CSSProperties} aria-hidden>
      <svg width={width} height={height}>
        {STRANDS.map((strand) => (
          <path key={strand} className={`pattern-cord-${strand}`} d={path} />
        ))}
      </svg>
      <Drawing svg={knobs[paint]} style={{ left: start.x - knob / 2, top: start.y - knob / 2, width: knob }} />
      {/* A capsule looks the same from both ends, so its light stays where the sun is. */}
      <Drawing svg={tips[paint]} style={{ left: end.x - tip / 2, top: end.y - tip / 3, width: tip, rotate: `${Math.atan(Math.tan((end.angle * Math.PI) / 180))}rad` }} />
      {joints.map(({ x, y }, i) => (
        <Drawing key={i} svg={knobs[paint]} style={{ left: x - joint / 2, top: y - joint / 2, width: joint }} />
      ))}
      <svg width={width} height={height} className="pattern-cord-arrows">
        {joints.map(({ x, y, angle }, i) => (
          <path key={i} d={ARROW} transform={`translate(${x} ${y}) rotate(${angle}) scale(${joint / 2})`} />
        ))}
      </svg>
    </div>
  );
}

/** Bands around the beads that belong together, one for every repetition. They appear one after the other: here, and here again. */
export function Repetitions({ shape, bead, unit }: CordProps & { unit: number }) {
  const { width, height, spots } = shape;
  const starts = spots.flatMap((_, i) => (i % unit === 0 ? i : []));
  return (
    <svg className="pattern-units" width={width} height={height} style={{ '--band': `${bead * 1.13}px`, '--line': `${Math.max(2, bead * 0.03)}px` } as CSSProperties} aria-hidden>
      {starts.map((from, i) => {
        const { wide, narrow } = bandAround(shape, from, Math.min(from + unit, spots.length) - 1);
        return (
          <g key={from} style={{ '--turn': i } as CSSProperties}>
            <path className="pattern-units-edge" d={wide} />
            <path className="pattern-units-edge" data-narrow d={narrow} />
            <path className="pattern-units-band" d={wide} />
            <path className="pattern-units-band" data-narrow d={narrow} />
          </g>
        );
      })}
    </svg>
  );
}
