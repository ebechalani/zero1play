// A square of vinyl, or a tile of a mosaic: every one a soft shape with a lip, a light side and a
// dark one. All of them share the colours in `PaintBox`.
import type { ReactNode } from 'react';
import type { Kind, PaintName, Shape } from './paints.ts';

/** The four steps of a colour: light, base, deep, and the shade of its sign. */
const COLOURS: Record<PaintName, [light: string, base: string, deep: string, sign: string]> = {
  coral: ['#ffaca2', '#fb6467', '#d93f57', '#a92b55'],
  orange: ['#ffc893', '#ff9640', '#e2681c', '#a43d12'],
  yellow: ['#ffe899', '#fdc62f', '#ef951c', '#b45a08'],
  leaf: ['#b4ea86', '#5cc45a', '#2e9e5b', '#11633f'],
  turquoise: ['#8af0e2', '#22c3b1', '#0e8f86', '#075a64'],
  blue: ['#8db4ff', '#3d74f0', '#1f4cc4', '#122c80'],
  purple: ['#cbb5ff', '#9166f7', '#6938d9', '#3f1f94'],
  pink: ['#ffd3e5', '#ff97c1', '#e45c99', '#a02f70'],
  wood: ['#e9bb85', '#bd7f45', '#8e5a34', '#573018'],
  ink: ['#6f80c2', '#35457f', '#1e2a5a', '#b7c4e6'],
};

/** From light to dark, for forms that are turned by 0 to 3 quarters: the sun stays where it is. */
const SUNLIGHT = [
  { x1: 0.1, y1: 0, x2: 0.85, y2: 1 },
  { x1: 0, y1: 0.9, x2: 1, y2: 0.15 },
  { x1: 0.9, y1: 1, x2: 0.15, y2: 0 },
  { x1: 1, y1: 0.1, x2: 0, y2: 0.85 },
];

/** The gradients of all pieces. */
export const PaintColours = () => (
  <defs>
    {Object.entries(COLOURS).flatMap(([paint, [light, base, deep]]) =>
      SUNLIGHT.map((direction, turn) => (
        <linearGradient key={`${paint}${turn}`} id={`gp-${paint}-${turn}`} {...direction}>
          <stop offset="0" stopColor={light} />
          <stop offset="0.42" stopColor={base} />
          <stop offset="0.78" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      )),
    )}
  </defs>
);
/** One for each stage and for each sheet of paper. */
export const PaintBox = () => (
  <svg className="gp-paint-box" width="0" height="0" aria-hidden="true">
    <PaintColours />
  </svg>
);

interface Form {
  path: string;
  line: number;
  /** One for each turn. */
  shines: string[];
  /** Where a sign has room, and how big it is. */
  sign: [x: number, y: number, size: number];
}
/** Forms in a square of 100. The line around them makes their corners round. */
const FORMS: Record<Shape, Form> = {
  square: { path: 'M20 18H80V74H20Z', line: 30, shines: ['M20 29Q21 17 34 16'], sign: [50, 46, 1] },
  circle: { path: 'M50 11A35 35 0 1 1 49.9 11Z', line: 16, shines: ['M21 39Q26 23 42 18'], sign: [50, 47, 0.95] },
  triangle: { path: 'M50 16L88 85H12Z', line: 14, shines: ['M29 62L42 38', 'M22 22L42 33', 'M24 20H42', 'M44 34L62 24'], sign: [50, 62, 0.72] },
  corner: { path: 'M13 15L85 87H13Z', line: 16, shines: ['M15 46V26', 'M18 38Q17 18 38 18', 'M38 18H58', 'M52 58L66 44'], sign: [36, 64, 0.72] },
  half: { path: 'M9 89A41 41 0 0 1 91 89Z', line: 12, shines: ['M19 73Q24 59 38 54', 'M18 19Q32 23 40 34', 'M20 17H38', 'M57 38Q63 25 77 20'], sign: [50, 74, 0.6] },
};

/** Drawn around 0, 0 in a box of 50. */
const SIGNS: Record<PaintName, ReactNode> = {
  coral: <circle r="12.5" />,
  orange: <rect x="-5.5" y="-19" width="11" height="38" rx="5.5" />,
  yellow: <path fillRule="evenodd" d="M0-18A18 18 0 1 1-.1-18ZM0-8.6A8.6 8.6 0 1 0 .1-8.6Z" />,
  leaf: <path d="M-16 16C-19-6-4-18 17-17C18 4 6 19-16 16Z" />,
  turquoise: <path d="M-21-3C-14-16-6-13 0-5S13 5 17-5L22 2C15 17 6 13 0 5S-12-5-16 6Z" />,
  blue: <path d="M-5-18H5V-5H18V5H5V18H-5V5H-18V-5H-5Z" strokeLinejoin="round" />,
  purple: <path d="M0-17L18 14H-18Z" />,
  pink: <path d="M0 17C-14 7-19 1-19-6C-19-17-5-19 0-9C5-19 19-17 19-6C19 1 14 7 0 17Z" />,
  wood: <path d="M-17-12H17V-3H-17ZM-17 4H17V13H-17Z" />,
  ink: <path d="M0-19L16 0L0 19L-16 0Z" />,
};

export const Sign = ({ paint, x, y, size }: { paint: PaintName; x: number; y: number; size: number }) => (
  <g className="gp-sign" transform={`translate(${x} ${y}) scale(${size})`}>
    <g transform="translate(0 2.4)" fill="#fff" opacity="0.38">{SIGNS[paint]}</g>
    <g fill={COLOURS[paint][3]} opacity="0.78">{SIGNS[paint]}</g>
  </g>
);

/** Where the middle of a sign is when the form is turned. */
function signPlace({ shape, turn }: Kind): [x: number, y: number, size: number] {
  const [x, y, size] = FORMS[shape].sign;
  return [...([[x, y], [100 - y, x], [100 - x, 100 - y], [y, 100 - x]] as const)[turn], size];
}
const turned = ({ turn }: Kind) => (turn === 0 ? undefined : `rotate(${turn * 90} 50 50)`);

/** One piece. The light always comes from the upper left, however its form is turned. */
export function Piece({ kind, sign }: { kind: Kind; sign: boolean }) {
  const { shape, turn, paint } = kind;
  const { path, line, shines } = FORMS[shape];
  const [x, y, size] = signPlace(kind);
  const deep = COLOURS[paint][2];
  const face = `url(#gp-${paint}-${turn})`;
  return (
    <svg className="gp-piece" viewBox="0 0 100 100" aria-hidden="true">
      <g transform="translate(0 5.5)">
        <path d={path} transform={turned(kind)} fill={deep} stroke={deep} strokeWidth={line} strokeLinejoin="round" />
      </g>
      <path d={path} transform={turned(kind)} fill={face} stroke={face} strokeWidth={line} strokeLinejoin="round" />
      {/* With attributes instead of a style sheet, because a picture in the album has none. */}
      <path d={shines[turn] ?? shines[0]} fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" opacity="0.72" />
      {sign && <Sign paint={paint} x={x} y={y} size={size} />}
    </svg>
  );
}

/** For paper: a light tint and a dark sign, which a printer without colours shows as well. A square fills its place to the lines. */
export function PrintedPiece({ kind }: { kind: Kind }) {
  const { shape, paint } = kind;
  const [x, y, size] = shape === 'square' ? [50, 50, 1.1] : signPlace(kind);
  const [light] = COLOURS[paint];
  return (
    <>
      {shape === 'square' ? <rect width="100" height="100" fill={light} /> : <path d={FORMS[shape].path} transform={turned(kind)} fill={light} stroke="#1e2a5a" strokeWidth="3" strokeLinejoin="round" />}
      <g fill="#1e2a5a" transform={`translate(${x} ${y}) scale(${size})`}>{SIGNS[paint]}</g>
    </>
  );
}
