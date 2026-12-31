import type { Curve } from './outline.ts';
import { curvePath } from './outline.ts';

/** A piece of the line, round and soft like everything else on the board. It grows from its first dot to the second. */
export const Cord = ({ curve, width }: { curve: Curve; width: number }) => {
  const d = curvePath(curve);
  return (
    <g className="dt-cord">
      <path d={d} pathLength={1} data-part="deep" strokeWidth={width} />
      <path d={d} pathLength={1} data-part="base" strokeWidth={width * 0.78} transform={`translate(${-width * 0.07} ${-width * 0.09})`} />
      <path d={d} pathLength={1} data-part="light" strokeWidth={width * 0.22} transform={`translate(${-width * 0.17} ${-width * 0.2})`} />
    </g>
  );
};
