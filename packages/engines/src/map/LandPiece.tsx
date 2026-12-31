// A land as a piece that can be held: thick, with light on its upper left side.
import { useId, type CSSProperties } from 'react';
import { PaintOn } from './Board.tsx';
import { outlineOf } from './maps.ts';
import type { Box } from './outline.ts';
import { paintOf } from './paints.ts';

/** The box of the picture around a land, with a little room for its edge. */
export function roomAround({ x, y, width, height }: Box, thick: number): Box {
  return { x: x - thick, y: y - thick, width: width + 2 * thick, height: height + 2 * thick };
}

export function LandPiece({ map, id, box, thick, className, style }: { map: string; id: string; box?: Box; thick?: number; className?: string; style?: CSSProperties }) {
  const key = useId().replace(/[^a-z0-9]/gi, '');
  const land = outlineOf(map).land(id);
  const paint = paintOf(map, id, land.tint);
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
