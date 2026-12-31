import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { BLIND_CRESCENT, type Room } from './rooms.ts';

export interface WindowProps extends Omit<ComponentPropsWithRef<'button'>, 'children'> {
  room: Room;
  wallpaper: number;
  isLit: boolean;
  /** Everybody has what they wanted: the friend behind this window sleeps or dances. */
  mood: 'sleep' | 'party' | null;
  /** A hint: this one has to be pressed. */
  hasMoon: boolean;
  invites: boolean;
  /** The window that is pressed now, or could be, would change this one. */
  isAimed: boolean;
  /** How far the last press was away, in windows: so much later it is seen here. */
  late: number;
  /** How often a press changed or shook this window. */
  beat: number;
}

/** A window with somebody or something behind it, a lamp, and a blind that comes down when it is dark. */
export function Window({ room, wallpaper, isLit, mood, hasMoon, invites, isAimed, late, beat, style, ...button }: WindowProps) {
  const isAsleep = mood === 'sleep' && room.asleep !== undefined;
  return (
    <button
      type="button"
      className="lo-window"
      data-lit={isLit || undefined}
      data-moon={hasMoon || undefined}
      data-invites={invites || undefined}
      data-aimed={isAimed || undefined}
      data-asleep={isAsleep || undefined}
      data-dances={(mood === 'party' && room.asleep !== undefined) || undefined}
      style={{ ...style, '--late': late } as CSSProperties}
      {...button}
    >
      <span className="lo-halo" />
      <span className="lo-frame" data-beat={beat === 0 ? undefined : beat % 2}>
        <span className="lo-room" data-wallpaper={wallpaper}>
          <Drawing className="lo-somebody" svg={(isAsleep && room.asleep) || room.awake} />
          <span className="lo-dark" />
          <span className="lo-blind">
            <i />
          </span>
          <span className="lo-glass" />
        </span>
      </span>
      <span className="lo-sill" />
      {hasMoon && <Drawing className="lo-hint" svg={BLIND_CRESCENT} />}
      {isAsleep && (
        <svg className="lo-snore" viewBox="0 0 60 60" aria-hidden="true">
          <path d="M6 44H20L6 58H20" />
          <path d="M26 22H36L26 33H36" />
          <path d="M44 4H51L44 12H51" />
        </svg>
      )}
    </button>
  );
}
