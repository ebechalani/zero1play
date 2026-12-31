// What a sign is made of: a groove in the board, paint that fills it, a ball to push and a hand that shows how.
import type { Ref } from 'react';
import type { Sign } from './sign.ts';
import { spot } from './spot.ts';
import { directionAt, distance, drawn, isDot, pointAt, type Point, type Track } from './track.ts';

const round = (value: number) => Math.round(value * 100) / 100;
/** Moves a copy of a line by a share of its width, so that light falls on it from the upper left. */
const shift = (width: number, x: number, y: number) => `translate(${round(width * x)} ${round(width * y)})`;

interface LinesProps {
  tracks: readonly Track[];
  width: number;
}

/** A channel in the board, as wide as a finger. Its upper left edge lies in the shade. */
export function Groove({ tracks, width }: LinesProps) {
  const line = tracks.map(({ points }) => drawn(points)).join('');
  return (
    <g className="tr-lines">
      <path d={line} stroke="var(--rim)" strokeWidth={width + 7} transform="translate(0.8 1.4)" />
      <path d={line} stroke="var(--hollow-deep)" strokeWidth={width + 3} />
      <path d={line} stroke="var(--hollow)" strokeWidth={width * 0.94} transform={shift(width, 0.03, 0.05)} />
    </g>
  );
}

/** From below: the shade, the colour, its light side and one bright line. */
const LAYERS = [
  { of: 'var(--deep)', width: 1, x: 0, y: 0, opacity: 1 },
  { of: 'var(--base)', width: 0.86, x: -0.035, y: -0.055, opacity: 1 },
  { of: 'var(--light)', width: 0.42, x: -0.13, y: -0.16, opacity: 0.6 },
  { of: 'var(--color-white)', width: 0.1, x: -0.22, y: -0.27, opacity: 0.75 },
];

/** Names of the two numbers that show how far a stroke is painted. The stage changes them while a finger moves. */
export const leftOf = (stroke: number) => `--left-${stroke}`;
export const shownOf = (stroke: number) => `--shown-${stroke}`;

/** Soft paint with volume. With `grows`, each stroke is only there as far as it has been followed. */
export function Paint({ tracks, width, grows = false, className }: LinesProps & { grows?: boolean; className?: string }) {
  return (
    <g className={className}>
      {LAYERS.map((layer) => (
        <g key={layer.of} className="tr-lines" stroke={layer.of} strokeWidth={round(width * layer.width)} opacity={layer.opacity} transform={shift(width, layer.x, layer.y)}>
          {tracks.map(({ points, length }, i) => (
            <path
              key={i}
              d={drawn(points)}
              style={grows ? { strokeDasharray: length > 0 ? `${round(length) + 1} ${round(length * 3 + 50)}` : undefined, strokeDashoffset: `var(${leftOf(i)}, 0)`, opacity: `var(${shownOf(i)}, 0)` } : undefined}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

interface Place extends Point {
  /** Degrees. */
  turn: number;
}

/** Points the way, from the beginning of a stroke to its end. */
export function Arrows({ track, width }: { track: Track; width: number }) {
  if (isDot(track)) return null;
  const count = Math.max(1, Math.round(track.length / 24));
  const size = width * 0.2;
  // Where a stroke goes back on itself, arrows of both ways would lie on each other.
  const places: Place[] = [];
  for (let i = 0; i < count; i++) {
    const at = ((i + 0.62) / count) * (track.points.length - 1);
    const { x, y } = pointAt(track, at);
    if (places.every((other) => distance(other, { x, y }) > width * 0.75)) places.push({ x, y, turn: directionAt(track, at) });
  }
  return (
    <g className="tr-lines" stroke="var(--arrow)" strokeWidth={round(width * 0.13)}>
      {places.map(({ x, y, turn }, i) => (
        <path key={i} d={`M${round(-size * 0.55)} ${round(-size)}L${round(size * 0.45)} 0L${round(-size * 0.55)} ${round(size)}`} transform={`translate(${round(x)} ${round(y)}) rotate(${round(turn)})`} />
      ))}
    </g>
  );
}

/** Here a stroke begins that comes later. Strokes that begin in the same place share their number with the first one. */
export function Starts({ tracks, from, size, n }: { tracks: readonly Track[]; from: number; size: number; n(value: number): string }) {
  return tracks.map(({ points: [{ x, y }] }, i) =>
    i <= from ? null : (
      <g key={i} transform={`translate(${round(x)} ${round(y)})`} className="tr-start">
        <circle r={size} fill="var(--color-white)" />
        <circle r={size * 0.82} fill="var(--deep)" />
        <text y={size * 0.36} fontSize={size * 1.1}>{n(i + 1)}</text>
      </g>
    ),
  );
}

/** A yellow Zero that wants to be pushed. */
export function Ball({ size, at, ref, id }: { size: number; at: Point; ref: Ref<SVGGElement>; id: string }) {
  return (
    <g ref={ref} className="tr-ball" style={spot(at)}>
      <defs>
        <radialGradient id={id} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#FFF0B8" />
          <stop offset="0.42" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#F08C1A" />
        </radialGradient>
      </defs>
      <circle className="tr-ring" r={size * 1.22} fill="none" stroke="var(--color-yellow)" strokeWidth={size * 0.22} />
      <g className="tr-ball-body">
        <circle r={size} cy={size * 0.13} fill="#C9620F" />
        <circle r={size} fill={`url(#${id})`} />
        <ellipse cx={-size * 0.4} cy={-size * 0.52} rx={size * 0.27} ry={size * 0.15} transform={`rotate(-30 ${-size * 0.4} ${-size * 0.52})`} fill="#fff" opacity="0.85" />
        <Face size={size} />
      </g>
    </g>
  );
}

/** Two eyes and a smile. */
export function Face({ size, x = 0, y = 0 }: { size: number; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="var(--color-ink)">
      <ellipse cx={-size * 0.32} cy={-size * 0.02} rx={size * 0.12} ry={size * 0.17} />
      <ellipse cx={size * 0.32} cy={-size * 0.02} rx={size * 0.12} ry={size * 0.17} />
      <circle cx={-size * 0.29} cy={-size * 0.08} r={size * 0.045} fill="#fff" />
      <circle cx={size * 0.35} cy={-size * 0.08} r={size * 0.045} fill="#fff" />
      <path d={`M${-size * 0.22} ${size * 0.27}Q0 ${size * 0.56} ${size * 0.22} ${size * 0.27}`} fill="none" stroke="var(--color-ink)" strokeWidth={size * 0.11} strokeLinecap="round" />
    </g>
  );
}

/** A white glove. The tip of its finger is where it is placed. */
export function Hand({ size, ref }: { size: number; ref: Ref<SVGGElement> }) {
  return (
    <g ref={ref} className="tr-hand" opacity="0">
      <g transform={`scale(${size / 10}) rotate(-24)`}>
        <circle r="5.2" fill="var(--color-yellow)" opacity="0.5" />
        <g strokeLinecap="round" fill="none">
          <path d="M1 2V20" stroke="#8593C4" strokeWidth="9.4" />
          <path d="M9 18V22M15 19V23" stroke="#8593C4" strokeWidth="8" />
          <ellipse cx="8" cy="26" rx="13" ry="11.4" fill="#8593C4" />
          <path d="M0 1V20" stroke="#F1F5FF" strokeWidth="8" />
          <path d="M8 17V21M14 18V22" stroke="#F1F5FF" strokeWidth="6.8" />
          <ellipse cx="7" cy="25" rx="12.2" ry="10.4" fill="#F1F5FF" />
          <path d="M4.4 19V15M11 20V17" stroke="#C6D1F0" strokeWidth="1.3" />
          <path d="M-1.6 1V13" stroke="#fff" strokeWidth="2.4" />
          <path d="M-3 35Q7 41 18 34" stroke="#2563EB" strokeWidth="5.4" />
          <path d="M-2 33.6Q6 39 14 34" stroke="#93B8FF" strokeWidth="1.7" />
        </g>
      </g>
    </g>
  );
}

/** The lines of a writing book, from one edge of the board to the other. The letters stand on the strong one. */
export function BookLines({ sign, left, right }: { sign: Sign; left: number; right: number }) {
  const [base, ...others] = sign.lines;
  if (base === undefined) return null;
  return (
    <g strokeLinecap="round">
      {others.map((y) => (
        <path key={y} d={`M${left} ${y}H${right}`} stroke="var(--line-soft)" strokeWidth="1.3" strokeDasharray="0.01 5" />
      ))}
      <path d={`M${left} ${base}H${right}`} stroke="var(--line)" strokeWidth="1.5" />
    </g>
  );
}

/** A finished shape is filled, and it smiles. */
const SMILES: Record<string, { x: number; y: number; size: number }> = {
  circle: { x: 50, y: 48, size: 26 },
  square: { x: 50, y: 50, size: 26 },
  triangle: { x: 56, y: 62, size: 20 },
  rectangle: { x: 66, y: 48, size: 25 },
  heart: { x: 54, y: 44, size: 25 },
  star: { x: 55, y: 50, size: 19 },
  house: { x: 58, y: 38, size: 13 },
};
export function Filling({ sign, name }: { sign: Sign; name: string }) {
  const smile = SMILES[name];
  if (!smile) return null;
  // The house is its walls and its roof. Its door stays open.
  const outlines = name === 'house' ? sign.tracks.slice(0, 2) : sign.tracks.slice(0, 1);
  return (
    <g>
      {outlines.map(({ points }, i) => <path key={i} d={`${drawn(points)}Z`} fill="var(--light)" />)}
      {name === 'house' && <path d={`${drawn(sign.tracks[2].points)}Z`} fill="var(--color-yellow-light)" />}
      <Face {...smile} />
    </g>
  );
}
