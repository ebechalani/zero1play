import { MARGIN, PITCH } from './layout.ts';

/** From the middle of the last bead in a row to where the cord turns round, in beads. */
const REACH = 0.36;
/** The knot at the beginning, in beads. */
const KNOT = { x: 0.15, r: 0.07 } as const;

interface CordProps {
  /** The first and the last place of every row. */
  rows: readonly { from: number; to: number }[];
  bead: number;
  width: number;
  height: number;
}

/**
 * One string through all the rows. It comes back between them, so that children who do not know yet how
 * lines are read can follow the program from its first bead to the last.
 */
export function Cord({ rows, bead, width, height }: CordProps) {
  const x = (col: number) => (MARGIN + col * PITCH.x + 0.5) * bead;
  const middle = (MARGIN + 0.5) * bead;
  /** Two half circles lead from one row to the next. */
  const [turn, half] = [(PITCH.y * bead) / 4, (PITCH.y * bead) / 2];
  const path = rows.map(({ from, to }, i) => {
    const start = i === 0 ? `M${KNOT.x * bead} ${middle}` : `H${x(from) - REACH * bead}a${turn} ${turn} 0 0 0 0 ${half}`;
    return `${start}H${x(to) + REACH * bead}${i < rows.length - 1 ? `a${turn} ${turn} 0 0 1 0 ${half}` : ''}`;
  });
  return (
    <svg className="rg-cord" width={width} height={height} aria-hidden>
      <circle className="rg-cord-edge" cx={KNOT.x * bead} cy={middle} r={KNOT.r * bead} />
      {(['edge', 'core', 'light'] as const).map((strand) => (
        <path key={strand} className={`rg-cord-${strand}`} d={path.join('')} />
      ))}
      <circle className="rg-cord-core" cx={KNOT.x * bead} cy={middle} r={KNOT.r * bead} />
    </svg>
  );
}
