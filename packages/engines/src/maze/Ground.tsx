import { memo, useId, useMemo } from 'react';
import { RIM } from './layout.ts';
import type { Look } from './logic.ts';
import type { Maze, View } from './maze.ts';
import { wallLines, wallShape } from './walls.ts';

interface Paint {
  /** The light that falls on it from the upper left, itself, and its side. */
  light: string;
  base: string;
  deep: string;
}
interface Material {
  floor: Paint;
  /** The round pads that show where one can stand. */
  pad: string;
  plate: Paint;
  under: string;
  walls: Paint[];
  shine: [string, number];
  details: string[];
  shadow: string;
}

const LEAVES: Paint = { light: '#7BD36B', base: '#3FAE5C', deep: '#1C7A55' };
const MATERIALS: Record<Look, Material> = {
  hedge: {
    floor: { light: '#FFF6DF', base: '#FCE7BC', deep: '#EBCB92' },
    pad: '#FFFDF3',
    plate: { light: '#B7E77B', base: '#7ACB62', deep: '#2E9E5B' },
    under: '#C98A4B',
    walls: [LEAVES, LEAVES],
    shine: ['#BCEE86', 0.8],
    details: ['#23875A', '#FFFFFF', '#FBBF24'],
    shadow: '#8A5A1E',
  },
  reef: {
    floor: { light: '#D9FBF5', base: '#AEEDE6', deep: '#7DD3D3' },
    pad: '#F2FFFC',
    plate: { light: '#7DE8DA', base: '#3CC4BC', deep: '#0E8F86' },
    under: '#EDB96E',
    walls: [
      { light: '#FF9FB0', base: '#F9688A', deep: '#C23A78' },
      { light: '#FFCB8F', base: '#FF9F4A', deep: '#D9603A' },
    ],
    shine: ['#FFFFFF', 0.6],
    details: ['#FFE9E0'],
    shadow: '#0B6470',
  },
  blocks: {
    floor: { light: '#FFF9EE', base: '#FBEBD3', deep: '#EACDA0' },
    pad: '#FFFFFF',
    plate: { light: '#FFE9C2', base: '#F2C078', deep: '#C98A4B' },
    under: '#8E5A34',
    walls: [
      { light: '#7FA9FF', base: '#3B74F0', deep: '#1B46B8' },
      { light: '#7DE8DA', base: '#2CC3B2', deep: '#0E8F86' },
      { light: '#FFE08A', base: '#FBBF24', deep: '#E07F18' },
    ],
    shine: ['#FFFFFF', 0.72],
    details: [],
    shadow: '#8E5A34',
  },
};
/** Hedges flower in another colour in every round. */
const PETALS = ['#FFFFFF', '#FFC2DA', '#FFE58F'];

/** How far the top of a wall is above the ground. */
const LIFT = 9;

/** The board with its walls. Nothing in it ever moves, so it is painted only once. */
export const Ground = memo(function Ground({ maze, view, look }: { maze: Maze; view: View; look: Look }) {
  const id = useId();
  const seed = maze.start * 31 + maze.goal + 1;
  const shape = useMemo(() => wallShape(wallLines(maze, view), look, seed), [maze, view, look, seed]);
  const { floor, pad, plate, under, walls, shine, details, shadow } = MATERIALS[look];
  const [width, height] = [view.cols * 100, view.rows * 100];
  const [side, top, bottom] = [RIM.side * 100, RIM.top * 100, RIM.bottom * 100];
  const sun = (name: string, { light, base }: Paint) => (
    <linearGradient id={`${id}${name}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width * 0.75} y2={height}>
      <stop offset="0" stopColor={light} />
      <stop offset="0.55" stopColor={base} />
    </linearGradient>
  );
  const paint = (name: string) => `url(#${id}${name})`;
  const plateHeight = height + top + bottom - 26;
  return (
    <svg className="mz-ground" viewBox={`${-side} ${-top} ${width + side * 2} ${height + top + bottom}`} aria-hidden="true">
      <defs>
        {sun('floor', floor)}
        {sun('plate', plate)}
        {walls.map((wall, i) => (
          <linearGradient key={i} id={`${id}wall${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width * 0.8} y2={height}>
            <stop offset="0" stopColor={wall.light} />
            <stop offset="0.4" stopColor={wall.base} />
          </linearGradient>
        ))}
        {shape.bodies.map((d, i) => (
          <path key={i} id={`${id}body${i}`} d={d} />
        ))}
      </defs>
      {/* The board: its earth, its edge and its top. */}
      <rect x={-side} y={-top + 26} width={width + side * 2} height={plateHeight} rx="46" fill={under} />
      <rect x={-side} y={-top + 14} width={width + side * 2} height={plateHeight} rx="46" fill={plate.deep} />
      <rect x={-side} y={-top} width={width + side * 2} height={plateHeight} rx="46" fill={paint('plate')} />
      <path d={`M${-side + 9} ${-top + 60}V${-top + 46}a37 37 0 0 1 37 -37H${width * 0.7}`} fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.5" />
      <rect width={width} height={height} rx="14" fill={paint('floor')} />
      {Array.from({ length: view.cols * view.rows }, (_, i) => (
        <circle key={i} cx={(i % view.cols) * 100 + 50} cy={Math.floor(i / view.cols) * 100 + 54} r="24" fill={pad} opacity="0.62" />
      ))}
      {/* The walls: shadow, side, top. */}
      <g fill={shadow} opacity="0.26" transform={`translate(8 ${LIFT + 11})`}>
        {shape.bodies.map((_, i) => <use key={i} href={`#${id}body${i}`} />)}
      </g>
      <g transform={`translate(0 ${LIFT})`}>
        {shape.bodies.map((_, i) => <use key={i} href={`#${id}body${i}`} fill={walls[i].deep} />)}
      </g>
      <g transform="translate(0 -1)">
        {shape.bodies.map((_, i) => <use key={i} href={`#${id}body${i}`} fill={paint(`wall${i}`)} />)}
        <path d={shape.shine} fill={shine[0]} opacity={shine[1]} />
        {details.map((color, i) => <path key={i} d={shape.details[i]} fill={look === 'hedge' && i === 1 ? PETALS[seed % PETALS.length] : color} />)}
      </g>
    </svg>
  );
});
