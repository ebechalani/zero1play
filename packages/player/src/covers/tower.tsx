import { useId } from 'react';
import type { RingShape } from '@zero1/engines/tower/layout.ts';
import { arcOn, marksOf, openingOf, outlineOf, RING_TOYS } from '@zero1/engines/tower/shapes.ts';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

interface Lying {
  ring: number;
  x: number;
  y: number;
  shape: RingShape;
  /** Nothing goes through its hole, because it is in the air. */
  turn?: number;
}
const FLOOR = 67;
const shapeOf = (width: number, step: number): RingShape => ({ width, step, hole: 2.6 });
/** Rings on one stick, from the bottom to the top. */
const pile = (x: number, rings: readonly number[], widths: readonly number[], step: number, floor = FLOOR): Lying[] =>
  rings.map((ring, place) => ({ ring, x, y: floor - step * (place + 0.5), shape: shapeOf(widths[place] ?? widths[0], step) }));

function Ring({ id, ring, x, y, shape, turn = 0 }: Lying & { id: string }) {
  const { base, light, shade } = RING_TOYS[ring];
  const outline = outlineOf(shape);
  const { cy, rx, ry } = openingOf(shape);
  const marks = marksOf(shape, RING_TOYS[ring].pattern);
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={outline} fill="#26307A" opacity="0.2" transform="translate(0.8 1.4)" />
      <path d={outline} fill={base} />
      <path d={marks.path} {...(marks.line === null ? { fill: '#fff' } : { fill: 'none', stroke: '#fff', strokeWidth: marks.line, strokeLinecap: 'round', strokeLinejoin: 'round' })} opacity="0.9" />
      <path d={outline} fill={`url(#${id}shade)`} />
      <path d={arcOn(shape, -60, -34, 0.62)} fill="none" stroke="#fff" strokeWidth={shape.step * 0.11} strokeLinecap="round" opacity="0.9" />
      <ellipse cy={cy} rx={rx} ry={ry} fill={shade} />
      <path d={`M${-rx} ${cy}A${rx} ${ry} 0 0 0 ${rx} ${cy}`} fill="none" stroke={light} strokeWidth="0.5" opacity="0.8" />
      {turn !== 0 && <Face y={shape.step * 0.5} />}
    </g>
  );
}

const Face = ({ y }: { y: number }) => (
  <g transform={`translate(0 ${y})`}>
    {[-2.5, 2.5].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="-0.6" rx="1" ry="1.35" fill="#1E2A5A" />
        <circle cx={x - 0.3} cy="-1.1" r="0.42" fill="#fff" />
      </g>
    ))}
    <path d="M-1 1.1Q0 2.1 1 1.1" fill="none" stroke="#1E2A5A" strokeWidth="0.6" strokeLinecap="round" />
  </g>
);

/** The part of a stick that can be seen: from the top of its rings upwards. */
const Stick = ({ id, x, from, to }: { id: string; x: number; from: number; to: number }) => (
  <>
    <path d={`M${x - 2.1} ${from}V${to + 2.1}A2.1 2.1 0 0 1 ${x + 2.1} ${to + 2.1}V${from}A2.1 0.7 0 0 1 ${x - 2.1} ${from}Z`} fill={`url(#${id}wood)`} />
  </>
);

const Plank = ({ id, x, width }: { id: string; x: number; width: number }) => (
  <>
    <rect x={x + 1} y={FLOOR - 1.5} width={width} height="11" rx="5.5" fill="#26307A" opacity="0.2" />
    <rect x={x} y={FLOOR - 3} width={width} height="11" rx="5.5" fill="#A96C3E" />
    <rect x={x} y={FLOOR - 4.6} width={width} height="9.2" rx="4.6" fill={`url(#${id}plank)`} />
  </>
);

/** Where a stick leaves the hole of its highest ring. */
const mouth = (rings: readonly Lying[]) => {
  const { y, shape } = rings.at(-1)!;
  const { cy, ry } = openingOf(shape);
  return y + cy + ry * 0.5;
};

function Same({ id }: { id: string }) {
  const built = pile(33, [2, 5], [38], 11.5);
  const model = pile(81, [2, 5, 0], [33], 10.2, 62);
  return (
    <>
      <Plank id={id} x={11} width={44} />
      {built.map((one) => <Ring key={one.ring} id={id} {...one} />)}
      <Stick id={id} x={33} from={mouth(built)} to={32} />
      <Ring id={id} ring={0} x={38} y={18} shape={shapeOf(38, 11.5)} turn={-9} />
      <ellipse cx="82" cy="71.5" rx="24.5" ry="6" fill="#26307A" opacity="0.2" />
      <path d="M58 63.5V68A23 5.6 0 0 0 104 68V63.5Z" fill="#5E30C9" />
      <ellipse cx="81" cy="63.5" rx="23" ry="5.6" fill="#A57BFA" />
      <path d="M60 63V28C60 10 102 10 102 28V63Q81 70 60 63Z" fill="#fff" opacity="0.34" />
      {model.map((one) => <Ring key={one.ring} id={id} {...one} />)}
      <Stick id={id} x={81} from={mouth(model)} to={24} />
      <path d="M60 63V28C60 10 102 10 102 28V63" fill="none" stroke="#fff" strokeWidth="1.4" />
      <path d="M63.8 44V29C63.8 23 67 20 71 18.4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

function Moving({ id }: { id: string }) {
  const left = pile(33, [6, 4, 2], [44, 34, 25], 12);
  return (
    <>
      <path d={`M112 ${FLOOR}V15`} stroke="#C98A4B" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M111 16C105 13 100 20 93 17L97 23L93 29.5C100 32 105 26 111 29Z" fill="#FF6464" />
      <path d="M109 18C105 16.6 101 20.5 96.5 20" fill="none" stroke="#FFB3A9" strokeWidth="1.6" strokeLinecap="round" />
      <Plank id={id} x={7} width={106} />
      {left.map((one) => <Ring key={one.ring} id={id} {...one} />)}
      <Stick id={id} x={33} from={mouth(left)} to={20} />
      <Stick id={id} x={85} from={FLOOR} to={20} />
      <path d="M38 13C46 5 58 4 66 8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 5.2" />
      <Ring id={id} ring={0} x={80} y={14} shape={shapeOf(20, 12)} turn={10} />
    </>
  );
}

function Stacker({ id }: { id: string }) {
  const piles = [pile(24, [4], [31], 10.5), pile(60, [3, 1, 6, 2], [31], 10.5), pile(96, [0, 5], [31], 10.5)];
  return (
    <>
      <Plank id={id} x={5} width={110} />
      {piles.map((rings) => (
        <g key={rings[0].x}>
          {rings.map((one) => <Ring key={one.ring} id={id} {...one} />)}
          <Stick id={id} x={rings[0].x} from={mouth(rings)} to={rings.length > 3 ? 14 : 24} />
        </g>
      ))}
    </>
  );
}

/** Both towers, and the sticks between which the rings move. */
const LOOKS = new Map([[Same, { x: 57, y: 44, width: 94 }], [Moving, { x: 55, y: 43, width: 94 }]]);

function Cover({ config }: CoverProps) {
  const id = useId();
  const Drawing = config.mode === 'moving' ? Moving : config.levels?.[1]?.most > 3 ? Stacker : Same;
  return (
    <Look {...LOOKS.get(Drawing)}>
    <Scene>
      <defs>
        <linearGradient id={`${id}shade`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.6" stopColor="#2A1B78" stopOpacity="0" />
          <stop offset="1" stopColor="#2A1B78" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={`${id}wood`}>
          <stop offset="0" stopColor="#F3BE79" />
          <stop offset="0.35" stopColor="#FFE6BC" />
          <stop offset="1" stopColor="#B4743F" />
        </linearGradient>
        <linearGradient id={`${id}plank`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE9C2" />
          <stop offset="1" stopColor="#EBB06D" />
        </linearGradient>
      </defs>
      <Drawing id={id} />
    </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'tower', Cover };
