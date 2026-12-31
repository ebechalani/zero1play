// The parts as drawings in black and white: every printer can do them, and a lamp waits for a yellow pencil.
import type { ReactNode } from 'react';
import { Body, Mark } from './Drawings.tsx';
import { endsOf, SIDES, type Part, type Placed } from './parts.ts';

const INK = '#1E2A5A';
const line = { fill: 'none', stroke: INK, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const thin = { ...line, strokeWidth: 3.5 } as const;
const shell = { fill: '#fff', stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' } as const;
const EDGE = ['100 50', '50 100', '0 50', '50 0'] as const;
const LEAD = ['M74 50H100', 'M50 74V100', 'M0 50H26', 'M50 0V26'] as const;

const Along = ({ rot, children }: { rot: number; children: ReactNode }) => <g transform={`rotate(${rot * 90} 50 50)`}>{children}</g>;
/** Lines up with its cables, but is never upside down. */
const Upright = ({ rot, children }: { rot: number; children: ReactNode }) => <Along rot={rot % 2}>{children}</Along>;

export const PaperLamp = ({ isLit = false }: { isLit?: boolean }) => (
  <g>
    {isLit && <path d="M50 2V-9M21 13L13 5M79 13L87 5M10 41H-1M90 41H101" {...thin} stroke="#E08A00" strokeWidth="5" />}
    <path d="M40 75V68Q26 58 26 41a24 24 0 0 1 48 0Q74 58 60 68V75Z" {...shell} fill={isLit ? '#FFD84D' : '#fff'} />
    <path d="M44 66L41 46l6 5 3-6 3 6 6-5-3 20" {...thin} strokeWidth="2.6" />
    <path d="M40 74H60V84Q60 90 50 90T40 84Z" {...shell} />
    <path d="M41 81H59" {...thin} strokeWidth="2.6" />
  </g>
);

function Shape({ part: { kind, rot }, isClosed }: { part: Pick<Part, 'kind' | 'rot'>; isClosed: boolean }) {
  switch (kind) {
    case 'lamp':
      return <PaperLamp />;
    case 'battery':
      return (
        <>
          <Along rot={rot}>
            <rect x="12" y="29" width="70" height="42" rx="7" {...shell} />
            <path d="M82 41h6v18h-6" {...shell} />
          </Along>
          <Along rot={rot}>
            <path d="M46 29V71M66 42V58M58 50H74" {...thin} strokeWidth="4.5" />
          </Along>
          {/* A minus stays level, however the battery lies. */}
          <path d="M-7 0H7" transform={`translate(${[[27, 50], [50, 27], [73, 50], [50, 73]][rot].join(' ')})`} {...line} />
        </>
      );
    case 'switch':
      return (
        <Upright rot={rot}>
          <rect x="16" y="42" width="68" height="30" rx="15" {...shell} />
          <circle cx="29" cy="57" r="5" fill={INK} />
          <circle cx="71" cy="57" r="5" fill={INK} />
          <path d={isClosed ? 'M29 55L72 53' : 'M29 55L63 24'} {...line} strokeWidth="7" />
        </Upright>
      );
    case 'push':
      return (
        <Upright rot={rot}>
          <rect x="18" y="46" width="64" height="26" rx="9" {...shell} />
          <path d={isClosed ? 'M35 46V41H65V46' : 'M35 46V28H65V46'} {...shell} />
        </Upright>
      );
    case 'motor':
      return (
        <>
          <circle cx="50" cy="50" r="32" {...shell} />
          {[0, 120, 240].map((turn) => (
            <path key={turn} d="M50 50Q36 38 44 24Q58 26 50 50Z" {...thin} transform={`rotate(${turn} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="5" fill={INK} />
        </>
      );
    case 'buzzer':
      return (
        <>
          <circle cx="50" cy="50" r="30" {...shell} />
          <circle cx="50" cy="50" r="8" {...thin} />
          <path d="M36 36a20 20 0 0 1 28 0M36 64a20 20 0 0 0 28 0" {...thin} />
        </>
      );
    case 'resistor':
      return (
        <Upright rot={rot}>
          <rect x="18" y="36" width="64" height="28" rx="9" {...shell} />
          <path d="M32 36V64M44 36V64M56 36V64M70 36V64" {...thin} />
        </Upright>
      );
    case 'led':
      return (
        <Along rot={rot}>
          <circle cx="50" cy="50" r="30" {...shell} />
          <path d="M37 35V65L61 50ZM63 35V65" {...line} fill="#fff" />
        </Along>
      );
    default:
      return <Body kind={kind} rot={rot} />;
  }
}

/** One part with its cables, on a field of 100 by 100. */
export function PaperPart({ part, isClosed = false, isLit = false }: { part: Pick<Part, 'kind' | 'rot' | 'mark'>; isClosed?: boolean; isLit?: boolean }) {
  const ends = endsOf(part);
  const { kind } = part;
  if (kind === 'wire' || kind === 'corner' || kind === 'tee') return <path d={ends.map((side) => `M50 50L${EDGE[side]}`).join('')} {...line} />;
  return (
    <>
      {SIDES.filter((side) => ends.includes(side)).map((side) => (
        <path key={side} d={LEAD[side]} {...line} />
      ))}
      {kind === 'lamp' ? <PaperLamp isLit={isLit} /> : <Shape part={part} isClosed={isClosed} />}
      {isLit && kind === 'led' && <circle cx="50" cy="50" r="30" fill="#FFD84D" opacity="0.6" />}
      {part.mark !== undefined && <Mark mark={part.mark} x={86} y={14} />}
    </>
  );
}

interface PaperBoardProps {
  cols: number;
  rows: number;
  parts: readonly Placed[];
  closed?: readonly string[];
  lit?: readonly string[];
  /** Where something has to be drawn. */
  gaps?: readonly { x: number; y: number }[];
  /** Millimetres for one stud. */
  cell: number;
}

export const PaperBoard = ({ cols, rows, parts, closed = [], lit = [], gaps = [], cell }: PaperBoardProps) => (
  <svg className="ci-paper-board" viewBox={`-14 -14 ${cols * 100 + 28} ${rows * 100 + 28}`} style={{ width: `${(cols + 0.28) * cell}mm` }} aria-hidden="true">
    <rect x="-11" y="-11" width={cols * 100 + 22} height={rows * 100 + 22} rx="30" fill="#fff" stroke="#8A97C8" strokeWidth="3" />
    {Array.from({ length: cols * rows }, (_, i) => (
      <circle key={i} cx={(i % cols) * 100 + 50} cy={Math.floor(i / cols) * 100 + 50} r="4" fill="#B9C4E6" />
    ))}
    {parts.map((part) => (
      <g key={part.id} transform={`translate(${part.x * 100} ${part.y * 100})`}>
        <PaperPart part={part} isClosed={closed.includes(part.id)} isLit={lit.includes(part.id)} />
      </g>
    ))}
    {gaps.map(({ x, y }) => (
      <rect key={`${x}${y}`} x={x * 100 + 7} y={y * 100 + 7} width="86" height="86" rx="20" fill="none" stroke={INK} strokeWidth="3.5" strokeDasharray="9 8" />
    ))}
  </svg>
);
