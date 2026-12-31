// What makes a way a little journey: who goes, where to, and what grows beside it.
import type { CSSProperties, ReactNode, Ref } from 'react';
import { createRng, type Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import type { Mat } from './Board.tsx';
import type { Frame } from './room.ts';
import { spot } from './spot.ts';
import { distance, drawn, type Point, type Track } from './track.ts';

/** Boats need water, and rockets need stars. */
export function matFor(traveller: Resource | undefined): Mat {
  const { travels, habitat } = (traveller?.attributes ?? {}) as Record<string, unknown>;
  if (travels === 'water' || habitat === 'water' || habitat === 'sea' || habitat === 'ocean') return 'water';
  return travels === 'space' ? 'space' : 'meadow';
}

/** Small things that stand where nobody walks. */
const THINGS: Record<Exclude<Mat, 'board'>, ReactNode[]> = {
  meadow: [
    <g key="tuft"><ellipse cy="3" rx="6.5" ry="2" fill="#2F9A4C" opacity="0.35" /><path d="M-4 3Q-6-2-7-4M-1 3Q-1-3-1.5-7M2 3Q4-2 6-5" stroke="#3FA955" strokeWidth="2.6" strokeLinecap="round" fill="none" /></g>,
    <g key="flower"><path d="M0 0V7" stroke="#3FA955" strokeWidth="1.8" strokeLinecap="round" /><g fill="#FF9AC4"><circle cy="-3.6" r="2.7" /><circle cx="3.5" cy="-1" r="2.7" /><circle cx="2.2" cy="3" r="2.7" /><circle cx="-2.2" cy="3" r="2.7" /><circle cx="-3.5" cy="-1" r="2.7" /></g><circle r="2.5" fill="#FBBF24" /><circle cx="-0.7" cy="-0.8" r="0.8" fill="#FFF0B8" /></g>,
    <g key="stone"><ellipse cy="2.5" rx="6" ry="2.2" fill="#2F9A4C" opacity="0.35" /><ellipse rx="5.4" ry="3.7" fill="#A9B7E2" /><ellipse cx="-0.6" cy="-0.7" rx="4.5" ry="2.8" fill="#D6DFF7" /><ellipse cx="-1.9" cy="-1.7" rx="1.5" ry="0.7" fill="#fff" /></g>,
  ],
  water: [
    <path key="waves" d="M-8 0Q-5.5-3.5-3 0T2 0T7 0" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.75" />,
    <path key="wave" d="M-5 0Q-2.5-3 0 0T5 0" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.6" />,
    <g key="lily"><ellipse cy="1.6" rx="6.5" ry="3.4" fill="#0E8F86" opacity="0.35" /><path d="M0 0L6-1.5A6.2 3.3 0 1 1 5.2-2.4Z" fill="#4DB95B" /><ellipse cx="-2" cy="-1.2" rx="2.4" ry="0.9" fill="#9BE07F" /></g>,
  ],
  space: [
    <circle key="star" r="1.3" fill="#FFE08A" />,
    <path key="twinkle" d="M0-4Q0.7-0.7 4 0Q0.7 0.7 0 4Q-0.7 0.7-4 0Q-0.7-0.7 0-4Z" fill="#FFE08A" />,
    <g key="planet"><circle r="4.2" fill="#C04F9A" /><circle cx="-0.5" cy="-0.6" r="3.5" fill="#F472B6" /><ellipse cx="-1.6" cy="-2" rx="1.3" ry="0.7" transform="rotate(-30 -1.6 -2)" fill="#FFD3E8" /></g>,
  ],
};

/** The same way always has the same flowers. */
export function Beside({ mat, frame: { view }, track, width, seed }: { mat: Exclude<Mat, 'board'>; frame: Frame; track: Track; width: number; seed: number }) {
  const rng = createRng(seed);
  const [start, end] = [track.points[0], track.points.at(-1)!];
  const placed: Point[] = [];
  for (let i = 0; i < 90 && placed.length < 11; i++) {
    const spot = { x: view.left + 13 + rng.next() * (view.width - 26), y: view.top + 10 + rng.next() * (view.height - 20) };
    const isFree = track.points.every((point) => distance(point, spot) > width / 2 + 10) && distance(start, spot) > 28 && distance(end, spot) > 28 && placed.every((other) => distance(other, spot) > 24);
    if (isFree) placed.push(spot);
  }
  return placed.map(({ x, y }, i) => <g key={i} transform={`translate(${x} ${y})`}>{THINGS[mat][i % 3]}</g>);
}

/** The road, with a line in its middle like on real ones. */
export const Middle = ({ track, width }: { track: Track; width: number }) => (
  <path className="tr-lines" d={drawn(track.points)} stroke="var(--middle)" strokeWidth={width * 0.09} strokeDasharray={`${width * 0.26} ${width * 0.36}`} />
);

interface FigureProps {
  resource: Resource | undefined;
  /** In units of the way. */
  size: number;
  at: Point;
  /** The picture looks to the left. */
  looksLeft?: boolean;
  isHappy?: boolean;
  /** A ring says "take me", until somebody does. */
  isCalling?: boolean;
  ref?: Ref<HTMLDivElement>;
  /** When there is no picture: a ball, or the hole that it rolls into. */
  children?: ReactNode;
}

/** Somebody on the way. */
export function Figure({ resource, size, at, looksLeft = false, isHappy, isCalling, ref, children }: FigureProps) {
  return (
    <div ref={ref} className="tr-figure" data-happy={isHappy || undefined} style={{ '--size': size, '--drawn': looksLeft ? -1 : 1, ...spot(at) } as CSSProperties}>
      {isCalling && <span className="tr-halo" />}
      <span className="tr-figure-body">{resource ? <Picture resource={resource} still alt="" className="tr-picture" /> : children}</span>
    </div>
  );
}
