import { useId } from 'react';
import { formOfBlock, formOfPiece, type Colour, type Form } from '@zero1/engines/tangram/forms.ts';
import { hang, SET, type Point } from '@zero1/engines/tangram/geometry.ts';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Light, middle and dark of the vinyl. */
const VINYL: Partial<Record<Colour, [string, string, string]>> = {
  orange: ['#FFC08A', '#FF9640', '#D45A35'],
  yellow: ['#FFE08A', '#FBBF24', '#F08C1A'],
  white: ['#FFFFFF', '#F4F7FF', '#BCCAF0'],
  coral: ['#FFA9A3', '#FF7A76', '#DE4560'],
};

interface Toy extends Point {
  form: Form;
  paint: Colour;
}
interface Picture {
  toys: Toy[];
  /** The piece that is on its way, and how it comes. */
  last: number;
  from: Point & { turn: number };
  /** Units of the drawing for one side of the small square, and where 0, 0 lies. */
  unit: number;
  origin: Point;
  /** The middle between the eyes. */
  face: Point & { size: number };
  /** What the round window of an island shows. */
  look: { x?: number; y?: number; width: number };
}

/** The turn of each piece, and the place of its first corner in steps of 1 and of the square root of 2. */
type Corner = readonly [turn: number, x: number, xRoot: number, y: number, yRoot: number];
const lay = (corners: readonly Corner[], paints: readonly Colour[]): Toy[] =>
  corners.map(([turn, x, xRoot, y, yRoot], i) => {
    const piece = hang(SET[i], turn, turn >= 8, 0, { x: x + xRoot * Math.SQRT2, y: y + yRoot * Math.SQRT2 });
    return { x: piece.x, y: piece.y, form: formOfPiece(piece.kind, piece.turn, piece.flip), paint: paints[i] };
  });

const FOX: Picture = {
  toys: lay(
    [[6, -2, 0, 0, 0], [4, 2, 0, 0, 0], [5, 0, 0, 2, 0], [2, -1, 0, 0, 0], [0, 0, 0, 0, 0], [2, 0, 0, 0, 0], [8, 2, 0, 0, 0]],
    ['orange', 'orange', 'white', 'orange', 'white', 'white', 'orange'],
  ),
  last: 1, from: { x: 1.35, y: -0.1, turn: 14 }, unit: 13, origin: { x: 54, y: 41 }, face: { x: 0, y: 0.75, size: 1.5 }, look: { x: 61, y: 43, width: 86 },
};
const CAT: Picture = {
  toys: lay(
    [[3, 0, 1, 0, 2], [1, 0, 1, 0, 2], [2, 0, 2, 0, 2], [3, 0, 0.5, 0, 0.5], [7, 0, 0.5, 0, 0.5], [1, 0, 0.5, 0, 0.5], [11, 0, 2, 0, 3]],
    ['orange', 'orange', 'yellow', 'orange', 'orange', 'yellow', 'yellow'],
  ),
  last: 6, from: { x: 1.1, y: -0.75, turn: 16 }, unit: 14, origin: { x: 34, y: 9 }, face: { x: 0.71, y: 1.41, size: 1.15 }, look: { x: 62, width: 90 },
};
const ROCKET: Picture = {
  toys: lay(
    [[2, 1, 0, 0, 0], [6, -1, 0, 2, 0], [1, 0, 0, -1, 0], [4, -1, 0, 2, 0], [6, 1, 0, 2, 0], [0, -0.5, 0, 2, 0], [0, -0.5, 0, 3, 0]],
    ['white', 'white', 'coral', 'coral', 'coral', 'yellow', 'orange'],
  ),
  last: 4, from: { x: 1.3, y: -0.5, turn: 16 }, unit: 12.5, origin: { x: 57, y: 21 }, face: { x: 0, y: 1, size: 1.5 }, look: { x: 61, y: 39, width: 82 },
};
const EAR = { shape: 'triangle', width: 1.5, height: 1.5, turn: 0 } as const;
/** The youngest build with simple shapes. */
const KITTEN: Picture = {
  toys: [
    { x: -1.1, y: -1.75, form: formOfBlock(EAR), paint: 'orange' },
    { x: 1.1, y: -1.75, form: formOfBlock(EAR), paint: 'orange' },
    { x: 0, y: 0, form: formOfBlock({ shape: 'circle', width: 3.6, height: 3.6, turn: 0 }), paint: 'yellow' },
  ],
  last: 1, from: { x: 1.15, y: -0.05, turn: 16 }, unit: 13.5, origin: { x: 54, y: 47 }, face: { x: 0, y: 0.2, size: 2 }, look: { y: 39, width: 78 },
};

function pictureFor({ mode, themes }: { mode?: string; themes?: string[] }): Picture {
  if (mode === 'first') return KITTEN;
  if (themes?.length !== 1) return FOX;
  return themes[0] === 'animals' ? CAT : ROCKET;
}

/** A picture that is almost finished. Its last piece is just arriving. */
function Cover({ config }: CoverProps) {
  const id = useId();
  const { toys, last, from, unit, origin, face, look } = pictureFor(config);
  const toy = ({ x, y, form: { path, gleam }, paint }: Toy, isComing: boolean) => (
    <g transform={`translate(${x + (isComing ? from.x : 0)} ${y + (isComing ? from.y : 0)}) rotate(${isComing ? from.turn : 0})`}>
      <path d={path} fill="#26307A" opacity="0.24" transform={isComing ? 'translate(0.18 0.42)' : 'translate(0.08 0.17)'} />
      <path d={path} fill={VINYL[paint]![2]} transform={isComing ? 'translate(0.02 0.12)' : 'translate(0 0.08)'} />
      <path d={path} fill={`url(#${id}${paint})`} />
      <path d={path} fill="none" stroke="#fff" strokeWidth="0.05" opacity="0.6" />
      <path d={`M${gleam.from.x} ${gleam.from.y}L${gleam.to.x} ${gleam.to.y}`} stroke="#fff" strokeWidth={gleam.width * 1.2} strokeLinecap="round" opacity="0.8" />
    </g>
  );
  const eyes = [-0.19, 0.19].map((x) => (
    <g key={x}>
      <ellipse cx={x} cy="-0.06" rx="0.09" ry="0.115" fill="#1E2A5A" />
      <circle cx={x - 0.03} cy="-0.1" r="0.034" fill="#fff" />
      <ellipse cx={x * 1.7} cy="0.12" rx="0.085" ry="0.055" fill="#FF6F86" opacity="0.5" />
    </g>
  ));
  return (
    <Look {...look}>
      <Scene>
        <defs>
          {Object.entries(VINYL).map(([paint, [light, base, deep]]) => (
            <linearGradient key={paint} id={`${id}${paint}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={light} />
              <stop offset="0.45" stopColor={base} />
              <stop offset="1.4" stopColor={deep} />
            </linearGradient>
          ))}
          <linearGradient id={`${id}frame`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8AF0E3" />
            <stop offset="0.4" stopColor="#2CC7B6" />
            <stop offset="1" stopColor="#129A90" />
          </linearGradient>
        </defs>
        <rect x="9" y="5.5" width="102" height="72" rx="10" fill="#0B6470" />
        <rect x="9" y="3" width="102" height="72" rx="10" fill={`url(#${id}frame)`} />
        <rect x="13" y="7" width="94" height="64" rx="7" fill="#9FB0E8" />
        <rect x="13.6" y="8" width="93.4" height="63" rx="6.6" fill="#E3E9FF" />
        <g transform={`translate(${origin.x} ${origin.y}) scale(${unit})`}>
          <g transform={`translate(${toys[last].x} ${toys[last].y})`}>
            <path d={toys[last].form.path} fill="#A9B8EC" stroke="#fff" strokeWidth="0.07" />
          </g>
          {toys.map((one, i) => (i === last ? null : <g key={i}>{toy(one, false)}</g>))}
          <g transform={`translate(${face.x} ${face.y}) scale(${face.size})`}>
            {eyes}
            <path d="M-0.11 0.1Q0 0.22 0.11 0.1" fill="none" stroke="#1E2A5A" strokeWidth="0.055" strokeLinecap="round" />
          </g>
          {toy(toys[last], true)}
        </g>
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'tangram', Cover };
