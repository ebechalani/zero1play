import type { CSSProperties } from 'react';
import { cx } from '@zero1/ui';
import './instruments.css';
import { KeyBadge, type KeyState } from './KeyFace.tsx';
import { pianoKeys } from './keys.ts';
import { isBlack, lookOf, MIDDLE_C, useNoteNames, whiteKeys } from './notes.ts';
import { NoteSign } from './signs.tsx';
import { useHands } from './useHands.ts';

export interface PianoProps {
  /** The lowest and the highest white key. */
  from: number;
  to: number;
  /** `time` is that of the event, for whoever measures a rhythm. */
  onPlay(pitch: number, time: number): void;
  /** Black keys as well. */
  black?: boolean;
  /** Every white key has its colour and its sign. */
  colors?: boolean;
  /** Writes the names of the notes on the white keys. */
  names?: boolean;
  stateOf?(pitch: number): KeyState | undefined;
  disabled?: boolean;
  /** A finger that glides over the instrument plays all of it. False where one wrong note would be a mistake. Default true. */
  glides?: boolean;
  /** The keys A S D F … of a computer play from this pitch on. Null: they do nothing. */
  firstKey?: number | null;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** A piano for many fingers that fills the box around it. It is never mirrored. */
export function Piano({ from, to, onPlay, black = false, colors = false, names = false, stateOf, disabled, glides = true, firstKey = MIDDLE_C, label, className, style }: PianoProps) {
  const { nameOf } = useNoteNames();
  const white = whiteKeys(from, to);
  const pitches = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((pitch) => black || !isBlack(pitch));
  const { isDown, tabIndexOf, hands } = useHands<HTMLDivElement>({ onPlay, disabled, glides, pitches, keyMap: firstKey === null ? null : pianoKeys(firstKey) });

  return (
    <div role="group" aria-label={label} dir="ltr" className={cx('mk-piano', className)} style={{ '--keys': white.length, ...style } as CSSProperties} data-colors={colors || undefined} {...hands}>
      <span className="mk-felt" />
      {pitches.map((pitch) => {
        const isDark = isBlack(pitch);
        const { paint, sign } = lookOf(pitch);
        const state = stateOf?.(pitch);
        return (
          <button
            key={pitch}
            type="button"
            tabIndex={tabIndexOf(pitch)}
            aria-label={nameOf(pitch)}
            className={cx('mk-key', !isDark && 'z1-paint')}
            data-pitch={pitch}
            data-black={isDark || undefined}
            data-paint={isDark ? undefined : colors ? paint : 'white'}
            data-down={isDown(pitch) || undefined}
            data-state={state}
            // White keys stand side by side, a black one above the line between two of them.
            style={{ '--at': isDark ? white.indexOf(pitch - 1) + 1 : white.indexOf(pitch) } as CSSProperties}
          >
            <span className="mk-cap">
              {!isDark && colors && <NoteSign name={sign} />}
              {!isDark && names && <span className="mk-name">{nameOf(pitch)}</span>}
            </span>
            <KeyBadge state={state} />
          </button>
        );
      })}
    </div>
  );
}
