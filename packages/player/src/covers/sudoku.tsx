import type { ReactNode } from 'react';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    {([
      ['frame', '#cbb6ff', '#8b5cf6', '#6938d9'], ['snow', '#ffffff', '#f7f9ff', '#e2e9fb'], ['mint', '#ecfcf9', '#d3f3ee', '#b5e6df'], ['gold', '#fff0b8', '#ffd54a', '#f5b51f'],
      ['ring', '#93b8ff', '#2f6cf0', '#1b46b8'], ['bar', '#ffe793', '#fbb91f', '#e07a10'], ['heart', '#ffb3a9', '#ff6464', '#cf3a55'], ['star', '#d5c3ff', '#8b5cf6', '#5f30cc'],
    ] as const).map(([id, light, base, deep]) => (
      <linearGradient key={id} id={`sdc-${id}`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
    ))}
  </defs>
);

/** Digits as lines, because covers have no letters. Each fills 10 × 14 around the middle. */
const DIGITS: Record<number, string> = {
  1: 'M-2.6-4.4L1-7V7',
  2: 'M-4-3.4A4 3.8 0 1 1 3.4-0.8L-4.2 7H4.4',
  3: 'M-3.8-5.6A3.9 3.5 0 1 1 0-0.4A4.2 3.8 0 1 1-4.2 5',
  4: 'M1.6 7V-7L-4.6 2.6H4.8',
  5: 'M3.6-7H-3L-3.6-0.8A4.4 4.2 0 1 1-4 5.2',
};
const Digit = ({ value, paint = '#1e2a5a' }: { value: number; paint?: string }) => (
  <path d={DIGITS[value]} fill="none" stroke={paint} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
);
const SHAPES: ReactNode[] = [
  <circle key="ring" r="4.6" fill="none" stroke="url(#sdc-ring)" strokeWidth="3.8" />,
  <rect key="bar" x="-2.7" y="-7" width="5.4" height="14" rx="2.7" fill="url(#sdc-bar)" />,
  <path key="heart" d="M0 6.4C-5.4 2.8-7-0.4-7-2.8A3.7 3.7 0 0 1 0-4.2A3.7 3.7 0 0 1 7-2.8C7-0.4 5.4 2.8 0 6.4Z" fill="url(#sdc-heart)" />,
  <path key="star" d="M0-7L2.2-2.4 7.2-1.9 3.4 1.5 4.5 6.4 0 3.8-4.5 6.4-3.4 1.5-7.2-1.9-2.2-2.4Z" fill="url(#sdc-star)" stroke="url(#sdc-star)" strokeWidth="1" strokeLinejoin="round" />,
];

const Frame = ({ children }: { children: ReactNode }) => (
  <g transform="translate(26 6)">
    <rect y="5.5" width="68" height="66" rx="9" fill="#1e2a5a" opacity="0.2" />
    <rect y="3" width="68" height="66" rx="9" fill="#5a30bd" />
    <rect width="68" height="66" rx="9" fill="url(#sdc-frame)" />
    <path d="M6 5.4Q8 3 12 2.8H28" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    {children}
  </g>
);

const PLACE = 14.6;
const x = (col: number) => 4.4 + col * PLACE + (col > 1 ? 1.2 : 0);
const y = (row: number) => 3.6 + row * PLACE + (row > 1 ? 1.2 : 0);

/** Where the last sign hovers, measured in the frame. */
const NEXT = { x: 1, y: 57 };

/** Four rows with blocks. 0 is a gap, and one gap waits with a glow. */
const ROWS = [[1, 3, 0, 2], [2, 0, 1, 3], [3, 1, 2, 0], [0, 2, 3, 1]];
function Blocks({ draw }: { draw(sign: number): ReactNode }) {
  return (
    <Frame>
      {[0, 1, 2, 3].map((i) => {
        const [col, row] = [(i % 2) * 2, Math.floor(i / 2) * 2];
        return <rect key={i} x={x(col)} y={y(row)} width={PLACE * 2 - 0.4} height={PLACE * 2 - 0.4} rx="4" fill={`url(#sdc-${i === 0 || i === 3 ? 'snow' : 'mint'})`} />;
      })}
      {ROWS.flatMap((signs, row) =>
        signs.map((sign, col) => {
          const isNext = row === 3 && col === 0;
          return (
            <g key={`${row}${col}`} transform={`translate(${x(col) + PLACE / 2 - 0.2} ${y(row) + PLACE / 2 - 0.2})`}>
              <rect x="-6.4" y="-6.4" width="12.8" height="12.8" rx="3.5" fill={isNext ? '#fff6d2' : sign ? '#fff' : '#d3dffa'} stroke={isNext ? '#ffb71b' : 'none'} strokeWidth="1.8" />
              {sign > 0 && <g transform="scale(0.72)">{draw(sign - 1)}</g>}
            </g>
          );
        }),
      )}
      {/* The sign that belongs there is on its way. */}
      <g transform={`translate(${NEXT.x} ${NEXT.y}) rotate(-10)`}>
        <rect x="-10" y="-8.8" width="20" height="20" rx="5.6" fill="#1e2a5a" opacity="0.25" />
        <rect x="-10" y="-9" width="20" height="20" rx="5.6" fill="#d68b12" />
        <rect x="-10" y="-10.4" width="20" height="20" rx="5.6" fill="url(#sdc-gold)" />
        <g transform="translate(0 -0.4) scale(1.02)">{draw(3)}</g>
      </g>
    </Frame>
  );
}

/** Three rows with coloured groups and their sums. */
function Cages() {
  const P = 19.4;
  const at = (col: number, row: number, w = 1, h = 1) => ({ x: 5.2 + col * P, y: 4.2 + row * P, width: w * P - 1.2, height: h * P - 1.2, rx: 4.6 });
  const label = (col: number, row: number, value: number) => (
    <g transform={`translate(${5.2 + col * P + 3.4} ${4.2 + row * P + 3.4})`}>
      <rect x="-4.8" y="-4.8" width="12" height="8.4" rx="3.8" fill="#fff" />
      <g transform="translate(-0.8 -0.6) scale(0.38)">
        <g transform="translate(-1 0)"><Digit value={value} /></g>
        <path d="M8 0H15M11.5-3.5V3.5" stroke="#1e2a5a" strokeWidth="2.8" strokeLinecap="round" />
      </g>
    </g>
  );
  const digit = (col: number, row: number, value: number, paint?: string) => (
    <g transform={`translate(${5.2 + (col + 0.5) * P + 2} ${4.2 + (row + 0.5) * P + 2.2}) scale(0.72)`}><Digit value={value} paint={paint} /></g>
  );
  return (
    <Frame>
      <rect {...at(0, 0, 2, 1)} fill="#ffe2a0" />
      <rect {...at(2, 0, 1, 2)} fill="#bfe2ff" />
      <rect {...at(0, 1, 1, 2)} fill="#ffcbdf" />
      <rect {...at(1, 1)} fill="#fff" />
      <rect {...at(1, 2, 2, 1)} fill="#c8efb1" />
      {digit(0, 0, 1, '#6938d9')}
      {digit(1, 0, 3, '#6938d9')}
      {digit(1, 1, 2)}
      {digit(2, 1, 3, '#6938d9')}
      {digit(0, 2, 2, '#6938d9')}
      {label(0, 0, 4)}
      {label(2, 0, 5)}
      {label(0, 1, 5)}
      {label(1, 2, 4)}
    </Frame>
  );
}

const Cover = ({ config, pictures, show }: CoverProps) => {
  const { signs, cages } = config as { signs?: string; cages?: boolean };
  // Real pictures lie above the drawing, in the squares of the same board.
  if (!cages && signs === 'pictures' && pictures.length >= 4) return <Pictures pictures={pictures} show={show} />;
  return (
    <Scene>
      <Paints />
      {cages ? <Cages /> : <Blocks draw={(sign) => (signs === 'numbers' ? <Digit value={sign + 1} paint={sign === 3 ? '#6938d9' : undefined} /> : SHAPES[sign])} />}
    </Scene>
  );
};

/** The drawing with nothing in its squares, and the pictures of this game on top. Measured in the 120 × 80 of a scene. */
function Pictures({ pictures, show }: Pick<CoverProps, 'pictures' | 'show'>) {
  const u = (length: number) => `${length / 1.2}cqw`;
  const box = (cx: number, cy: number, side: number) => ({ position: 'absolute', left: u(26 + cx - side / 2), top: u(6 + cy - side / 2), width: u(side), height: u(side) }) as const;
  return (
    <span style={{ position: 'absolute', left: 0, top: `calc(50% - ${u(40)})`, width: u(120), height: u(80) }}>
      <Scene>
        <Paints />
        <Blocks draw={() => null} />
      </Scene>
      {ROWS.flatMap((signs, row) =>
        signs.map((sign, col) => sign > 0 && <span key={`${row}${col}`} style={box(x(col) + PLACE / 2 - 0.2, y(row) + PLACE / 2 - 0.2, 12.4)}>{show(pictures[sign - 1])}</span>),
      )}
      <span style={{ ...box(NEXT.x, NEXT.y - 0.4, 17.5), rotate: '-10deg' }}>{show(pictures[3])}</span>
    </span>
  );
}

export const cover: EngineCover = { icon: 'sudoku', Cover };
