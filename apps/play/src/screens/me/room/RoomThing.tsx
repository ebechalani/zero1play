import { memo, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { isOnWall, outlineOf } from './placing.ts';
import { arrive } from './reactions.ts';
import type { Puff } from './things.ts';
import type { Piece } from './useRoom.ts';

export interface RoomThingProps {
  piece: Piece;
  /** Its z-index inside the room. */
  depth: number;
  name: string;
  /** Its lamp is on. */
  lit?: boolean;
  /** Counts the touches, so that hearts and bubbles fly up again. */
  touched?: number;
  selected?: boolean;
  /** Somebody carries it at the moment. */
  away?: boolean;
  /** Id of a text that explains the keys. */
  help?: string;
  /** Where it was let go, in units of the room. Read once, when it arrives at its place. */
  released: Map<string, { x: number; y: number }>;
}

/**
 * One thing in the room. The button is as large as what one sees of the drawing, not as its canvas.
 * What a touch does is decided by the room, which finds the thing by `data-thing`.
 */
export const RoomThing = memo(function RoomThing({ piece, depth, name, lit = false, touched = 0, selected, away = false, help, released }: RoomThingProps) {
  const { item, thing, reward } = piece;
  const box = outlineOf(piece);
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef<{ x: number; y: number } | null>(null);
  const { left: x, top: y } = box;
  const [width, height] = [box.right - x, box.bottom - y];

  useLayoutEffect(() => {
    const element = button.current!;
    const letGo = released.get(item.id);
    released.delete(item.id);
    const from = letGo ?? was.current;
    was.current = { x, y };
    if (!from) return;
    const unit = element.offsetWidth / width;
    const [dx, dy] = [(from.x - x) * unit, (from.y - y) * unit];
    if (Math.hypot(dx, dy) > 1) arrive(element, dx, dy, letGo ? 'drop' : 'glide');
    // Only a new place starts a journey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, y]);

  const [left, top, right, bottom] = thing.box;
  const [w, h] = [right - left, bottom - top];
  const hangs = isOnWall(depth);
  return (
    <button
      ref={button}
      type="button"
      className="room-thing"
      data-thing={item.id}
      data-kind={thing.kind}
      data-hangs={hangs || undefined}
      data-alive={thing.alive}
      data-lit={lit || undefined}
      data-away={away || undefined}
      aria-label={name}
      aria-pressed={selected}
      aria-describedby={help}
      style={{ '--x': x, '--y': y, '--w': width, '--h': height, '--late': `${-(item.x * 7) % 5}s`, zIndex: depth } as CSSProperties}
    >
      {thing.foot && !hangs && <Shadow foot={thing.foot} piece={piece} />}
      <span className="room-body">
        <span className="room-turned" data-flip={item.flip || undefined}>
          {thing.light && (
            <span
              className="room-light"
              style={{ left: `${((thing.light[0] - left) / w) * 100}%`, top: `${((thing.light[1] - top) / h) * 100}%`, width: `${((thing.light[2] * 2) / w) * 100}%` }}
            />
          )}
          <span className="room-picture" style={canvasOf(piece)}>
            <RewardPicture reward={reward} />
          </span>
        </span>
      </span>
      {thing.puff && touched > 0 && <Puffs key={touched} kind={thing.puff} />}
    </button>
  );
});

/** What a thing standing somewhere takes from the light. It stays on the ground when the thing hops. */
function Shadow({ foot, piece: { item, thing } }: { foot: readonly [number, number]; piece: Piece }) {
  const [left, , right] = thing.box;
  const [from, to] = item.flip ? [right - foot[1], right - foot[0]] : [foot[0] - left, foot[1] - left];
  const width = ((to - from) * thing.width * item.scale) / 512;
  return (
    <span className="room-ground">
      <span className="room-shadow" style={{ left: `${(from / (right - left)) * 100}%`, width: `${((to - from) / (right - left)) * 100}%`, '--deep': Math.min(12 + width * 0.12, 48) } as CSSProperties} />
    </span>
  );
}

/** Lays the canvas of a drawing so that the part one sees of it fills the box. Uploaded pictures fill it by themselves. */
export function canvasOf({ thing, reward }: Pick<Piece, 'thing' | 'reward'>): CSSProperties {
  if (reward.image) return { inset: 0, width: '100%', height: '100%' };
  const [left, top, right, bottom] = thing.box;
  const [w, h] = [right - left, bottom - top];
  return { left: `${(-left / w) * 100}%`, top: `${(-top / h) * 100}%`, width: `${(512 / w) * 100}%`, height: `${(512 / h) * 100}%` };
}

const SIGNS: Record<Exclude<Puff, 'bubbles'>, IconName> = { hearts: 'heart', notes: 'music', stars: 'star' };
/** Where each one starts, how far it drifts, and when. */
const PATHS = [[24, -12, 0], [52, 6, 90], [76, 14, 210], [38, -4, 330], [64, 10, 460]] as const;

function Puffs({ kind }: { kind: Puff }) {
  return (
    <span className="room-puffs" data-kind={kind} aria-hidden>
      {PATHS.map(([left, drift, wait]) => (
        <span key={left} style={{ left: `${left}%`, '--drift': `${drift * 0.25}rem`, animationDelay: `${wait}ms` } as CSSProperties}>
          {kind !== 'bubbles' && <Icon name={SIGNS[kind]} />}
        </span>
      ))}
    </span>
  );
}
