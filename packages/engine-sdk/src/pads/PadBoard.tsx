import { createContext, useContext, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx, useSoundFeedback, type ToyColor } from '@zero1/ui';
import { walkWithArrows } from '../layout/arrows.ts';
import { useMarks } from '../pieces/useMarks.ts';
import { useReducedMotion } from '../shared/motion.ts';
import { usePress } from '../shared/press.ts';
import { useStageSize, type Size } from '../shared/useStageSize.ts';
import { useEcho } from './echo.ts';
import type { PadKey, PadPlan } from './layouts.ts';
import { plainSign } from './match.ts';
import './pads.css';

/** The room that a `PadStage` gives to the pad inside of it. Elsewhere a pad fills the box around it. */
export const PadRoomContext = createContext<Size | null>(null);

/** What a key shows and says. */
export interface KeyFace {
  face: ReactNode;
  /** Colour of the cap. */
  paint: ToyColor;
  /** For screen readers, when the face is a drawing. */
  label?: string;
  pressed?: boolean;
}

/** What the keyboard and the number pad have in common. */
export interface PadProps {
  /** Signs that glow: "press this one". They are also the first stop of the Tab key. */
  glow?: string | readonly string[];
  /** Only these signs can be pressed, the others step back. Without it all of them can. */
  enabled?: readonly string[];
  /** Ignores touches. Pass `env.paused || env.reveal`. */
  paused?: boolean;
  /** No clicking sound, for games that answer every key with a sound of their own. */
  silent?: boolean;
  /** Colour of the case. */
  paint?: ToyColor;
  className?: string;
}

interface BoardProps extends PadProps {
  label: string;
  plan(room: Size): PadPlan;
  faceOf(key: PadKey): KeyFace;
  /** False when the game did not want it. */
  onPress(key: PadKey): boolean;
}

const listOf = (signs: string | readonly string[] | undefined) => (typeof signs === 'string' ? [signs] : (signs ?? [])).map(plainSign);

/** A case with keys. It lies in every language as it does in reality: from left to right. */
export function PadBoard({ glow, enabled, paused = false, silent = false, paint = 'blue', className, label, plan, faceOf, onPress }: BoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const measured = useStageSize(ref);
  const given = useContext(PadRoomContext);
  const { rows, cell, size } = plan(given ?? measured);
  const sound = useSoundFeedback();
  const calm = useReducedMotion();
  const marks = useMarks();
  const [visited, setVisited] = useState<string | null>(null);

  const [glowing, allowed] = [listOf(glow), enabled && listOf(enabled)];
  const ids = rows.flat().map(({ id }) => id);
  /** One stop for the Tab key. From there the arrows walk on. */
  const stop = visited !== null && ids.includes(visited) ? visited : (ids.find((id) => glowing.includes(plainSign(id))) ?? ids[0]);

  /** Shows that a key went down, or that the game shook its head about it. */
  const answer = (id: string, isWelcome: boolean) => {
    const key = [...(ref.current?.querySelectorAll<HTMLElement>('[data-key]') ?? [])].find(({ dataset }) => dataset.key !== undefined && plainSign(dataset.key) === id);
    if (!key) return;
    if (!isWelcome) marks.flash(key.dataset.key!, 'retry');
    else if (!calm) key.firstElementChild?.animate([{ transform: 'translateY(var(--lip))' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
  };
  useEcho(answer);

  return (
    <div ref={ref} className={cx('z1-pad-room', className)} data-given={given ? '' : undefined}>
      {cell.width > 0 && (
        <div
          role="group"
          aria-label={label}
          dir="ltr"
          className="z1-paint z1-pad"
          data-paint={paint}
          style={{ '--key-w': `${cell.width}px`, '--key-h': `${cell.height}px`, width: size.width, height: size.height } as CSSProperties}
          onKeyDown={walkWithArrows}
          onFocus={({ target }) => setVisited((target as HTMLElement).dataset.key ?? null)}
          // A key that was clicked must not get the focus, or the next space of the real keyboard would press it again.
          onMouseDown={(event) => event.preventDefault()}
        >
          {rows.map((row, y) => (
            <div key={y} className="z1-pad-row">
              {row.map((key) => (
                <Key
                  key={key.id}
                  padKey={key}
                  {...faceOf(key)}
                  isGlowing={glowing.includes(plainSign(key.id))}
                  isOff={allowed !== undefined && key.action === undefined && !allowed.includes(plainSign(key.id))}
                  isRefused={marks.of(key.id) === 'retry'}
                  isStop={key.id === stop}
                  onPress={() => {
                    if (paused) return;
                    if (!silent) sound?.('tap');
                    answer(plainSign(key.id), onPress(key));
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface KeyProps extends KeyFace {
  padKey: PadKey;
  isGlowing: boolean;
  isOff: boolean;
  isRefused: boolean;
  isStop: boolean;
  onPress(): void;
}

/** The button is as large as its place in the row, so that a finger between two keys still finds one. */
function Key({ padKey: { id, action, width }, face, paint, label, pressed, isGlowing, isOff, isRefused, isStop, onPress }: KeyProps) {
  const press = usePress<HTMLButtonElement>(() => !isOff && onPress());
  return (
    <button
      type="button"
      className="z1-key"
      data-key={id}
      data-action={action}
      data-glow={isGlowing || undefined}
      data-refused={isRefused || undefined}
      style={width === 1 ? undefined : ({ '--wide': width } as CSSProperties)}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={isOff || undefined}
      tabIndex={isStop ? 0 : -1}
      {...press}
    >
      <span className="z1-paint z1-key-cap" data-paint={isGlowing ? 'yellow' : paint}>
        {face}
      </span>
    </button>
  );
}
