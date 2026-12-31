import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { labelsFor } from './halves.ts';
import { spotOf, valueAt, type SkyRoom } from './skyRoom.ts';
import { S } from './strings.ts';
import type { GuessGame } from './useGuess.ts';

/** Every number is a stone. Those that cannot be any more sink into the water. */
export function Stones({ game, room, max }: { game: GuessGame; room: SkyRoom; max: number }) {
  const { t, n } = useLocale();
  const { at, answer, tip, tries, mayPlay, isPossible } = game;
  const press = usePress<HTMLButtonElement>((button) => {
    const value = Number(button.dataset.value);
    if (!game.ask(value)) button.animate?.([0, -8, 7, -4, 0].map((x) => ({ transform: `translateX(${x}%)` })), 380);
  });
  return (
    <div className="sg-strip sg-water" style={{ height: room.strip, '--stone': `${room.stone}px`, '--cols': room.cols } as CSSProperties} role="group" aria-label={t(S.line)} onKeyDown={walkWithArrows} data-new={(tries.length === 0 && mayPlay) || undefined}>
      {Array.from({ length: max }, (_, i) => i + 1).map((value) => {
        const isIn = isPossible(value) || (answer === 'found' && value === at);
        return (
          <button
            key={value} type="button" className="sg-stone" data-value={value} data-gone={!isIn || undefined} data-found={(answer === 'found' && value === at) || undefined}
            data-tip={(tip?.isNamed && tip.value === value) || undefined} data-middle={(tip && Math.abs(value - tip.value) <= 1 && isIn) || undefined}
            style={{ '--i': value } as CSSProperties} aria-label={isIn ? t(S.ask, { n: n(value) }) : t(S.gone, { n: n(value) })} {...press}
          >
            <b>{n(value)}</b>
          </button>
        );
      })}
    </div>
  );
}

const JUMP: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10, Home: -Infinity, End: Infinity };

/** A long line. It always shows what is still possible, so it gets shorter and its numbers move apart. */
export function Rope({ game, room, canSlide }: { game: GuessGame; room: SkyRoom; canSlide: boolean }) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const isHeld = useRef(false);
  const { span, at, tip, mayPlay, tries, answer, phase } = game;
  const labels = labelsFor(span, Math.max(2, Math.floor((room.sky.width - room.edge * 2) / (74 * room.zoom))));
  const length = span.high - span.low;
  const xOf = (value: number) => spotOf(value, span, room, 'rope');
  const slide = (event: PointerEvent) => {
    const { left, width } = box.current!.getBoundingClientRect();
    // Somebody may show the stage smaller than it is.
    game.move(valueAt(((event.clientX - left) / width) * room.sky.width, span, room));
  };
  const keyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.repeat) return void (at !== null && game.ask(at));
    const jump = JUMP[event.key];
    if (jump === undefined) return;
    event.preventDefault();
    game.move((at ?? span.low) + jump);
  };
  const handle = canSlide && {
    role: 'slider', tabIndex: 0, 'aria-label': t(S.line), 'aria-valuemin': span.low, 'aria-valuemax': span.high, 'aria-valuenow': at ?? span.low, 'aria-valuetext': n(at ?? span.low), onKeyDown: keyDown,
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0 || !mayPlay) return;
      isHeld.current = true;
      box.current!.setPointerCapture(event.pointerId);
      // The line gets shorter first, and then its numbers are at other places.
      if (phase === 'look') game.goOn();
      else slide(event);
    },
    onPointerMove: (event: PointerEvent) => isHeld.current && slide(event),
    onPointerUp: () => (isHeld.current = false),
    onPointerCancel: () => (isHeld.current = false),
  };
  return (
    <div ref={box} className="sg-strip sg-meadow" style={{ height: room.strip }} data-slides={canSlide || undefined} data-new={(canSlide && tries.length === 0 && at === null && mayPlay) || undefined} {...handle}>
      <span className="sg-rope" style={{ left: room.edge - 14 * room.zoom, right: room.edge - 14 * room.zoom }} />
      {/* A tick for every number, as soon as they are far enough apart. */}
      {length <= 60 && length > 0 && Array.from({ length: length + 1 }, (_, i) => span.low + i).map((value) => <i key={value} className="sg-tick" style={{ transform: `translateX(${xOf(value)}px)` }} />)}
      {labels.map((value) => (
        <span key={value} className="sg-label" data-end={value === span.low || value === span.high || undefined} style={{ '--x': `${xOf(value)}px` } as CSSProperties}>
          <i />
          <b>{n(value)}</b>
        </span>
      ))}
      {tip && (
        <span className="sg-star" style={{ '--x': `${xOf(tip.value)}px` } as CSSProperties}>
          <Icon name="star" />
          {tip.isNamed && <b>{n(tip.value)}</b>}
        </span>
      )}
      {(canSlide || at !== null) && <span className="sg-knob" data-found={answer === 'found' || undefined} style={{ '--x': `${xOf(at ?? span.low)}px` } as CSSProperties} />}
    </div>
  );
}
