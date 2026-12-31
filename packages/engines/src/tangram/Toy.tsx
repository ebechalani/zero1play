import { memo, useId } from 'react';
import type { Colour, Form } from './forms.ts';

export interface ToyProps {
  form: Form;
  paint: Colour;
  /** Pixels for one side of the small square. */
  unit: number;
  /** It lies in the figure, so its edge and its shadow are gone. */
  flat?: boolean;
  /** Room for fingers around a small piece, in pixels. */
  reach?: number;
}

/** One piece of vinyl. It is drawn anew for every direction, so the sun always stays on the upper left. */
export const Toy = memo(function Toy({ form: { path, box, gleam }, paint, unit, flat = false, reach = 0 }: ToyProps) {
  const id = useId();
  const { left, top, width, height } = box;
  const sun = { x1: left, y1: top, x2: left + width, y2: top + height, gradientUnits: 'userSpaceOnUse' } as const;
  return (
    <svg
      className="tg-toy z1-paint"
      data-paint={paint}
      width={width * unit}
      height={height * unit}
      viewBox={`${left} ${top} ${width} ${height}`}
     
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}face`} {...sun}>
          <stop offset="0" className="tg-light" />
          <stop offset="0.42" className="tg-base-stop" />
          <stop offset="1" className="tg-dusk" />
        </linearGradient>
        <linearGradient id={`${id}rim`} {...sun}>
          <stop offset="0.05" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.55" className="tg-deep" stopOpacity="0.1" />
          <stop offset="0.95" className="tg-deep" stopOpacity="0.95" />
        </linearGradient>
        <clipPath id={`${id}clip`}>
          <path d={path} />
        </clipPath>
      </defs>
      <path d={path} className="tg-aura" />
      <g className="tg-below" data-flat={flat || undefined}>
        <path d={path} className="tg-shadow" transform="translate(0.1 0.24)" />
        <path d={path} className="tg-edge" transform="translate(0 0.1)" />
      </g>
      <path d={path} className="tg-hit" fill={`url(#${id}face)`} strokeWidth={(reach * 2) / unit} />
      <g clipPath={`url(#${id}clip)`} pointerEvents="none">
        <path d={path} fill="none" stroke={`url(#${id}rim)`} strokeWidth="0.15" />
        <line className="tg-gleam" x1={gleam.from.x} y1={gleam.from.y} x2={gleam.to.x} y2={gleam.to.y} strokeWidth={gleam.width} />
      </g>
    </svg>
  );
});
