// The finished picture for the album: the same pieces in the same light, without the table around them.
import type { Ref } from 'react';
import type { Cells } from './painting.ts';
import type { Kind } from './paints.ts';
import { PaintColours, Piece } from './Piece.tsx';

/** Side of a square, and of the rim around all of them. */
const CELL = 100;
const EDGE = 24;

export function KeptSheet({ cells, cols, kinds, ref }: { cells: Cells; cols: number; kinds: readonly Kind[]; ref: Ref<SVGSVGElement> }) {
  const [width, height] = [cols * CELL + 2 * EDGE, (cells.length / cols) * CELL + 2 * EDGE];
  return (
    <svg ref={ref} viewBox={`0 0 ${width} ${height}`}>
      <PaintColours />
      <path d={`M0 0H${width}V${height}H0Z`} fill="#f7faff" />
      {cells.map((kind, index) => (
        <svg key={index} x={EDGE + (index % cols) * CELL} y={EDGE + Math.floor(index / cols) * CELL} width={CELL} height={CELL} viewBox="0 0 100 100">
          {kind === 0 ? <rect x="7" y="7" width="86" height="86" rx="25" fill="#e3ebfd" /> : <Piece kind={kinds[kind - 1]!} sign={false} />}
        </svg>
      ))}
    </svg>
  );
}
