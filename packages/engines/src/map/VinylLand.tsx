// A land as a piece that can be held: thick, with light on its upper left side.
import { useId, type CSSProperties } from 'react';
import type { Box, Land } from './outline.ts';
import type { Paint } from './paints.ts';

/** Light comes from the upper left. */
export const PaintOn = ({ id, paint }: { id: string; paint: Paint }) => (
  <linearGradient id={id} x1="0.15" y1="0" x2="0.85" y2="1">
    <stop offset="0" stopColor={paint.light} />
    <stop offset="0.45" stopColor={paint.base} />
    <stop offset="1" stopColor={paint.deep} />
  </linearGradient>
);

/** The box of the picture around a land, with a little room for its edge. */
export function roomAround({ x, y, width, height }: Box, thick: number): Box {
  return { x: x - thick, y: y - thick, width: width + 2 * thick, height: height + 2 * thick };
}

export function VinylLand({ land, paint, box, thick, className, style }: { land: Pick<Land, 'shape' | 'box'>; paint: Paint; box?: Box; thick?: number; className?: string; style?: CSSProperties }) {
  const key = useId().replace(/[^a-z0-9]/gi, '');
  const edge = thick ?? Math.max(land.box.width, land.box.height) * 0.045;
  const { x, y, width, height } = box ?? roomAround(land.box, edge);
  return (
    <svg className={className} style={style} viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true">
      <defs>
        <PaintOn id={key} paint={paint} />
        <clipPath id={`${key}c`}>
          <path d={land.shape} />
        </clipPath>
        <radialGradient id={`${key}l`} cx="0.28" cy="0.18" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={land.shape} fill={paint.edge} transform={`translate(0 ${edge * 0.8})`} />
      <path d={land.shape} fill={`url(#${key})`} />
      <g clipPath={`url(#${key}c)`}>
        {/* The core shade along the lower right side, and the light above it. */}
        <path d={`${land.shape}M${x - width} ${y - height}h${3 * width}v${3 * height}h${-3 * width}Z`} fillRule="evenodd" fill={paint.edge} opacity="0.3" transform={`translate(${-edge * 0.5} ${-edge * 0.6})`} />
        <rect x={x} y={y} width={width} height={height} fill={`url(#${key}l)`} />
      </g>
    </svg>
  );
}
