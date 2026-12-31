import { useRef, type CSSProperties } from 'react';
import { useStageSize } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import './instruments.css';
import { KeyBadge, type KeyState } from './KeyFace.tsx';
import { barKeys } from './keys.ts';
import { lookOf, useNoteNames } from './notes.ts';
import { NoteSign } from './signs.tsx';
import { useHands } from './useHands.ts';

export interface XylophoneProps {
  /** One bar for each pitch, from the lowest to the highest. */
  bars: readonly number[];
  /** `time` is that of the event, for whoever measures a rhythm. */
  onPlay(pitch: number, time: number): void;
  stateOf?(pitch: number): KeyState | undefined;
  disabled?: boolean;
  /** A finger that glides over the instrument plays all of it. False where one wrong note would be a mistake. Default true. */
  glides?: boolean;
  /** The digits of a computer play the bars. Default true. */
  digits?: boolean;
  /** Writes the names of the notes on the bars. */
  names?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** The widest bar, compared with its length. */
const WIDEST = 0.42;
/** The highest bar has this share of the length of the lowest. */
const SHORTEST = 0.56;

/**
 * Bars on a wooden frame. It fills the box around it; in a box that is higher than wide it lies on its
 * side, with the lowest and longest bar at the bottom, so that small fingers always have wide bars.
 */
export function Xylophone({ bars, onPlay, stateOf, disabled, glides = true, digits = true, names = false, label, className, style }: XylophoneProps) {
  const { nameOf } = useNoteNames();
  const box = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(box);
  const { isDown, tabIndexOf, hands } = useHands<HTMLDivElement>({ onPlay, disabled, glides, pitches: bars, keyMap: digits ? barKeys(bars) : null });

  const isLying = height > width && width / bars.length < 84;
  const [along, across] = isLying ? [height, width] : [width, height];
  const pace = Math.min(along / bars.length, across * WIDEST);
  const start = (along - pace * bars.length) / 2;
  const lengthOf = (index: number) => across * (1 - (1 - SHORTEST) * (index / Math.max(1, bars.length - 1)));
  /** Places the lowest bar on the left, or at the bottom. */
  const placed = (at: number, size: number, length: number): CSSProperties =>
    isLying ? { bottom: at, height: size, width: length, left: (width - length) / 2 } : { left: at, width: size, height: length, top: (height - length) / 2 };
  const struck = bars.findIndex((pitch) => stateOf?.(pitch) === 'lit' || isDown(pitch));

  return (
    <div ref={box} role="group" aria-label={label} dir="ltr" className={cx('mk-xylophone', className)} style={{ '--bar': `${pace}px`, ...style } as CSSProperties} data-lying={isLying || undefined} {...hands}>
      {width > 0 && (
        <>
          <Rails {...{ width, height, isLying, start }} />
          {bars.map((pitch, index) => {
            const { paint, sign } = lookOf(pitch);
            const state = stateOf?.(pitch);
            return (
              <button
                key={pitch}
                type="button"
                tabIndex={tabIndexOf(pitch)}
                aria-label={nameOf(pitch)}
                className="mk-bar z1-paint"
                data-pitch={pitch}
                data-paint={paint}
                data-down={isDown(pitch) || undefined}
                data-state={state}
                style={placed(start + index * pace, pace, lengthOf(index))}
              >
                <span className="mk-cap">
                  <NoteSign name={sign} />
                  {names && <span className="mk-name">{nameOf(pitch)}</span>}
                </span>
                <KeyBadge state={state} />
              </button>
            );
          })}
          <Mallet {...{ width, height, isLying }} at={struck < 0 ? null : start + (struck + 0.5) * pace} size={pace} />
        </>
      )}
    </div>
  );
}

/** Two wooden beams below the bars. They come together where the bars are short. */
function Rails({ width, height, isLying, start }: { width: number; height: number; isLying: boolean; start: number }) {
  const [along, across] = isLying ? [height, width] : [width, height];
  const beam = Math.max(12, across * 0.075);
  const edge = Math.max(beam / 2, start - beam * 0.4);
  return (
    <svg className="mk-rails" width={width} height={height} aria-hidden="true">
      {[-1, 1].map((side) => {
        const [low, high] = [0.5 + side * 0.29, 0.5 + side * 0.165].map((share) => share * across);
        const ends = isLying ? [low, along - edge, high, edge] : [edge, low, along - edge, high];
        return (
          <g key={side} strokeLinecap="round">
            <path d={`M${ends[0]} ${ends[1]! + beam * 0.22}L${ends[2]} ${ends[3]! + beam * 0.22}`} stroke="var(--color-wood-shade)" strokeWidth={beam} />
            <path d={`M${ends[0]} ${ends[1]}L${ends[2]} ${ends[3]}`} stroke="var(--color-wood-deep)" strokeWidth={beam} />
            <path d={`M${ends[0]} ${ends[1]! - beam * 0.16}L${ends[2]} ${ends[3]! - beam * 0.16}`} stroke="var(--color-wood)" strokeWidth={beam * 0.5} />
          </g>
        );
      })}
    </svg>
  );
}

/** Hits the bar that sounds. Until then it waits beside the short bars. */
function Mallet({ width, height, isLying, at, size }: { width: number; height: number; isLying: boolean; at: number | null; size: number }) {
  const length = Math.min(Math.max(width, height) * 0.3, size * 2.2, 190);
  const head = Math.min(size * 0.5, 46);
  // There is always some room beside the short bars.
  const rest = isLying ? [width - head * 0.9, head] : [width - length * 0.98, height - head * 0.62];
  const [x, y] = at === null ? rest : isLying ? [width * 0.7, height - at] : [at, height * 0.66];
  const angle = at !== null ? -32 : isLying ? 14 : -88;
  return (
    <span
      className="mk-mallet"
      data-hits={at !== null || undefined}
      style={{ '--head': `${head}px`, height: length, width: head, transform: `translate(${x - head / 2}px, ${y - head / 2}px) rotate(${angle}deg)` } as CSSProperties}
      aria-hidden="true"
    />
  );
}
