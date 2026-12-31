// A bubble at the edge of the window shows what lies out of sight: something that was missed, the next thing, or the gate.
import { useRef, useState, type Ref } from 'react';
import { clamp } from '../kit/pictures.ts';
import { isOpen, type Submarine } from './dive.ts';
import { VINYL } from './paint.tsx';
import type { SeaScene } from './sea.ts';
import { Shell, SHELLS, Weed } from './SeaThings.tsx';

/** What the bubble points at: the number of a thing, or -1 for the gate. */
export interface Sight {
  goal: number;
  side: 'left' | 'right';
}

/** `from` and `to` are the edges of what the window shows. Null: something to do is in sight. */
export function sightOf(scene: SeaScene, sub: Submarine, from: number, to: number): Sight | null {
  if (sub.phase === 'arrived') return null;
  if (isOpen(sub)) return scene.gate.x > to ? { goal: -1, side: 'right' } : null;
  const missing = scene.things.flatMap(({ x }, i) => (sub.taken[i] ? [] : [{ x, i }]));
  const missed = missing.findLast(({ x }) => x < from);
  if (missed) return { goal: missed.i, side: 'left' };
  return missing.some(({ x }) => x <= to) ? null : { goal: missing[0].i, side: 'right' };
}

/** Remembers the bubble. It is drawn anew only when it shows something else. */
export function useSight() {
  const [sight, setSight] = useState<Sight | null>(null);
  const last = useRef<Sight | null>(null);
  const see = (next: Sight | null) => {
    if (last.current?.goal === next?.goal && last.current?.side === next?.side) return;
    last.current = next;
    setSight(next);
  };
  return { sight, see };
}

/** How high the bubble hangs, in pixels of a window that is `height` high. */
export const levelOf = (y: number, size: number, height: number) => clamp(y - size / 2, 6, height - size - 6);

export function Compass({ ref, sight, isWhale }: { ref: Ref<HTMLDivElement>; sight: Sight | null; isWhale: boolean }) {
  return (
    <div ref={ref} className="pi-compass" data-to={sight?.side}>
      {sight && (
        <svg viewBox="-13 -13 26 26" aria-hidden="true">
          <g className="pi-compass-nudge">
            <path d="M4.6 -7.4 L12 0 L4.6 7.4 Z" fill={VINYL.yellow[1]} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" transform={sight.side === 'left' ? 'rotate(180)' : undefined} />
            <circle cy="0.9" r="8.6" fill="#141C44" opacity="0.28" />
            <circle r="8.4" fill="#fff" />
            <circle r="7.2" fill="#D8F7FF" />
            <g transform="scale(0.86)">
              {sight.goal < 0 ? (
                <>
                  <ellipse rx="3.7" ry="6" fill={VINYL.yellow[0]} />
                  <ellipse rx="3.7" ry="6" fill="none" stroke={VINYL.yellow[1]} strokeWidth="2" />
                </>
              ) : isWhale ? (
                <g transform="scale(0.72)">
                  <Weed />
                </g>
              ) : (
                <Shell color={SHELLS[sight.goal % SHELLS.length]} />
              )}
            </g>
          </g>
        </svg>
      )}
    </div>
  );
}
