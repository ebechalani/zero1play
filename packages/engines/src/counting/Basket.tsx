import { useId } from 'react';
import type { BasketShape } from './room.ts';

const n = (value: number) => Math.round(value * 10) / 10;

/** A wide basket, woven from Ones and Zeros like all baskets of this world. It takes its colours from the paint around it. */
export function BasketArt({ shape }: { shape: BasketShape }) {
  const { width, height, rim, opening: o } = shape;
  const id = useId();
  const [left, right, top, bottom] = [o.x, o.x + o.width, o.y, o.y + o.height];
  // The wall leans inwards a little and stands on the ground with round corners.
  const lean = Math.min(rim * 0.9, o.width * 0.04);
  const ground = height - rim * 0.35;
  const round = Math.min(o.radius * 0.9, (ground - bottom) * 1.1);
  const middle = bottom - o.radius;
  const wall = `M${n(left + 1)} ${n(middle)}L${n(left + lean)} ${n(ground - round)}Q${n(left + lean)} ${n(ground)} ${n(left + lean + round)} ${n(ground)}L${n(right - lean - round)} ${n(ground)}Q${n(right - lean)} ${n(ground)} ${n(right - lean)} ${n(ground - round)}L${n(right - 1)} ${n(middle)}Z`;
  const handle = (side: -1 | 1) => {
    const [x, y, out] = [side < 0 ? left + rim * 0.5 : right - rim * 0.5, top + o.height * 0.46, o.x + rim * 0.1];
    const half = Math.min(o.height * 0.22, rim * 3.4);
    return `M${n(x)} ${n(y - half)}C${n(x + side * out * 1.25)} ${n(y - half)} ${n(x + side * out * 1.25)} ${n(y + half)} ${n(x)} ${n(y + half)}`;
  };
  const edge = { x: n(left + rim / 2), y: n(top + rim / 2), width: n(o.width - rim), height: n(o.height - rim), rx: n(o.radius - rim / 2) };
  return (
    <svg className="count-basket-art" viewBox={`0 0 ${n(width)} ${n(height)}`} aria-hidden>
      <defs>
        <radialGradient id={`${id}s`}>
          <stop offset="0" stopColor="var(--shade)" stopOpacity="0.55" />
          <stop offset="0.7" stopColor="var(--shade)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--shade)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0.12" y2="1">
          <stop offset="0" stopColor="var(--deep)" />
          <stop offset="0.3" stopColor="var(--base)" />
          <stop offset="0.7" stopColor="var(--base)" />
          <stop offset="1" stopColor="var(--deep)" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0.2" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="color-mix(in oklab, var(--base) 70%, var(--deep))" />
          <stop offset="0.22" stopColor="color-mix(in oklab, var(--light) 80%, var(--base))" />
          <stop offset="1" stopColor="color-mix(in oklab, var(--light) 55%, white)" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="color-mix(in oklab, var(--light) 60%, white)" />
          <stop offset="0.5" stopColor="var(--light)" stopOpacity="0.6" />
          <stop offset="1" stopColor="var(--light)" stopOpacity="0.15" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={wall} />
        </clipPath>
      </defs>
      <ellipse cx={n(width / 2)} cy={n(ground - rim * 0.1)} rx={n(o.width * 0.52)} ry={n(rim * 1.1)} fill={`url(#${id}s)`} />
      {([-1, 1] as const).map((side) => (
        <g key={side} fill="none" strokeLinecap="round">
          <path d={handle(side)} stroke="var(--shade)" strokeWidth={n(rim * 0.74)} />
          <path d={handle(side)} stroke="var(--base)" strokeWidth={n(rim * 0.52)} />
          <path d={handle(side)} stroke="var(--light)" strokeOpacity="0.8" strokeWidth={n(rim * 0.16)} transform={`translate(${n(-rim * 0.08)} ${n(-rim * 0.06)})`} />
        </g>
      ))}
      <path d={wall} fill={`url(#${id}w)`} />
      <g clipPath={`url(#${id}c)`}>
        <Weave left={left} right={right} top={bottom - rim * 0.6} bottom={ground} thickness={rim * 0.62} />
      </g>
      <rect {...edge} fill={`url(#${id}g)`} />
      {/* The rim: dark below, light above, and a highlight. */}
      <g fill="none">
        <rect {...edge} stroke="var(--shade)" strokeOpacity="0.28" strokeWidth={n(rim * 1.5)} transform={`translate(${n(rim * 0.1)} ${n(rim * 0.24)})`} />
        <rect {...edge} stroke="var(--deep)" strokeWidth={n(rim)} />
        <rect {...edge} stroke="var(--base)" strokeWidth={n(rim * 0.78)} transform={`translate(0 ${n(-rim * 0.09)})`} />
        <rect {...edge} stroke={`url(#${id}h)`} strokeWidth={n(rim * 0.26)} transform={`translate(${n(-rim * 0.06)} ${n(-rim * 0.2)})`} />
      </g>
    </svg>
  );
}

/** Rows of Ones and Zeros, each shifted against the one above. */
function Weave({ left, right, top, bottom, thickness }: { left: number; right: number; top: number; bottom: number; thickness: number }) {
  const rows = Math.max(2, Math.round((bottom - top) / (thickness * 1.5)));
  const pitch = (bottom - top) / rows;
  const [one, gap] = [thickness * 2.1, thickness * 1.42];
  return Array.from({ length: rows + 1 }, (_, row) => {
    const d = `M${n(left - thickness)} ${n(top + pitch * (row + 0.4))}H${n(right + thickness)}`;
    const dashes = { strokeDasharray: `${n(one)} ${n(gap)} 0 ${n(gap)}`, strokeDashoffset: n(row * (one + 2 * gap) * 0.5) };
    return (
      <g key={row} fill="none" strokeLinecap="round">
        <path d={d} {...dashes} stroke="var(--shade)" strokeOpacity="0.45" strokeWidth={n(thickness)} transform={`translate(${n(thickness * 0.08)} ${n(thickness * 0.2)})`} />
        <path d={d} {...dashes} stroke="color-mix(in oklab, var(--light) 34%, var(--base))" strokeWidth={n(thickness)} />
        <path d={d} {...dashes} stroke="var(--light)" strokeOpacity="0.8" strokeWidth={n(thickness * 0.24)} transform={`translate(0 ${n(-thickness * 0.2)})`} />
      </g>
    );
  });
}
