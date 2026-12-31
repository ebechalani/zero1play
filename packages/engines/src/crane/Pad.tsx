import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Box } from './room.ts';
import { DIRECTION_NAMES, S } from './strings.ts';
import { RUN, type Motion } from './useCrane.ts';
import { DIRECTIONS, type Direction } from './world.ts';

/** Whoever holds a button this long wants to go further than one place. */
const LONG = 340;

interface PadProps {
  box: Box;
  motion: Motion;
  /** Nobody has touched it yet, and there is something to steer. */
  invites: boolean;
  speed: number;
  /** False when the way ends here. */
  onStep(direction: Direction, pace?: number): boolean;
}

/** Four big buttons around a stick that leans wherever the crane goes. */
export function Pad({ box, motion, invites, speed, onStep }: PadProps) {
  const { t } = useLocale();
  // The ring that glows around it, and its shadow, stay inside of the box.
  const size = box.width * 0.93;
  const lean = motion.kind === 'step' || motion.kind === 'bump' ? motion.direction : undefined;
  return (
    <div className="cr-pad" role="group" aria-label={t(S.pad)} data-invites={invites || undefined} style={{ left: box.x + (box.width - size) / 2, top: box.y + (box.height - size) / 2, '--d': `${size}px` } as CSSProperties}>
      <i className="cr-pad-base" />
      <div className="cr-petals">
        {DIRECTIONS.map((direction) => (
          <Petal key={direction} direction={direction} label={t(DIRECTION_NAMES[direction])} speed={speed} onStep={onStep} />
        ))}
      </div>
      <i key={lean ? motion.key : 'still'} className="cr-stick" data-lean={lean} />
    </div>
  );
}

/** One quarter. A tap is one step; holding it goes on until something is in the way. */
function Petal({ direction, label, speed, onStep }: { direction: Direction; label: string; speed: number } & Pick<PadProps, 'onStep'>) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The steps of a long press are done. Letting go is not another one. */
  const wasLong = useRef(false);
  const latest = useRef(onStep);
  useEffect(() => {
    latest.current = onStep;
  });
  const letGo = () => clearTimeout(timer.current);
  useEffect(() => letGo, []);
  const hold = ({ button }: PointerEvent) => {
    letGo();
    if (button !== 0) return;
    wasLong.current = false;
    const goOn = () => {
      wasLong.current = true;
      if (latest.current(direction, RUN)) timer.current = setTimeout(goOn, RUN / speed);
    };
    timer.current = setTimeout(goOn, LONG);
  };
  const press = usePress<HTMLButtonElement>(() => {
    letGo();
    if (!wasLong.current) onStep(direction);
    wasLong.current = false;
  });
  return (
    <button
      type="button"
      className="cr-petal"
      data-direction={direction}
      aria-label={label}
      {...press}
      onPointerDown={hold}
      onPointerUp={(event) => {
        letGo();
        press.onPointerUp(event);
      }}
      onPointerLeave={letGo}
      onPointerCancel={letGo}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 9C26 9 27.5 9.8 28.8 11.3L40 24.5C42.8 27.9 40.8 32 36.5 32H11.5C7.2 32 5.2 27.9 8 24.5L19.2 11.3C20.5 9.8 22 9 24 9Z" />
      </svg>
    </button>
  );
}
