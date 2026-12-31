// A small wheel with numbers: roll it with a finger, press plus and minus, or use the keys.
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

export interface WheelProps {
  value: number;
  max: number;
  min?: number;
  label: string;
  onChange(value: number): void;
  tone?: 'above' | 'below' | 'ones' | 'tenths';
  /** `right` stays, and nobody can turn it any more. */
  isRight?: boolean;
  /** Goes up whenever it shakes its head. */
  shaken?: number;
  /** The way to the answer: this button beckons. */
  calling?: 'up' | 'down' | null;
  isStill: boolean;
}

/** Milliseconds within which a second digit belongs to the first one. */
const TOGETHER = 900;

export function Wheel({ value, max, min = 0, label, onChange, tone = 'above', isRight = false, shaken = 0, calling = null, isStill }: WheelProps) {
  const { t, n } = useLocale();
  const drum = useRef<HTMLDivElement>(null);
  const grip = useRef<{ y: number; value: number } | null>(null);
  const typedAt = useRef(-Infinity);
  const box = useRef<HTMLDivElement>(null);
  /** The number that did not fit. It keeps its colour until the wheel turns. */
  const [refused, setRefused] = useState<number | null>(null);
  const refuse = useEffectEvent(() => {
    setRefused(value);
    box.current!.animate([0, -7, 7, -5, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 460 });
  });
  useEffect(() => {
    if (shaken > 0) refuse();
  }, [shaken]);
  const go = (to: number) => {
    const next = Math.max(min, Math.min(max, to));
    if (isStill || isRight) return;
    if (next !== value) return onChange(next);
    // It cannot turn any further, and says so.
    drum.current!.animate([{ transform: 'none' }, { transform: `translateY(${to > value ? -6 : 6}%)` }, { transform: 'none' }], { duration: 200 });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const { key, timeStamp } = event;
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[key];
    const digit = '٠١٢٣٤٥٦٧٨٩'.includes(key) ? '٠١٢٣٤٥٦٧٨٩'.indexOf(key) : /^\d$/.test(key) ? Number(key) : null;
    if (step) go(value + step);
    else if (digit !== null) {
      const both = value * 10 + digit;
      go(timeStamp - typedAt.current < TOGETHER && both <= max ? both : digit);
      typedAt.current = timeStamp;
    } else return;
    event.preventDefault();
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    grip.current = { y: event.clientY, value };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = ({ clientY }: PointerEvent) => {
    if (!grip.current) return;
    const turned = Math.round((grip.current.y - clientY) / (drum.current!.clientHeight * 0.62));
    const next = Math.max(min, Math.min(max, grip.current.value + turned));
    if (next !== value) go(next);
  };
  const letGo = () => (grip.current = null);
  const near = Array.from({ length: 5 }, (_, i) => value - 2 + i).filter((number) => number >= min && number <= max);
  return (
    <div ref={box} className="fx-wheel" data-tone={tone} data-right={isRight || undefined} data-refused={(refused === value && !isRight) || undefined} dir="ltr">
      <Turn icon="minus" label={t(S.down)} isCalling={calling === 'down'} isAtEnd={value === min} onPress={() => go(value - 1)} />
      <div
        ref={drum}
        className="fx-drum"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={value}
        aria-valuetext={n(value)}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-readonly={isRight || undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      >
        {near.map((number) => (
          <b key={number} aria-hidden style={{ '--at': number - value } as CSSProperties} data-now={number === value || undefined}>
            {n(number)}
          </b>
        ))}
      </div>
      <Turn icon="plus" label={t(S.up)} isCalling={calling === 'up'} isAtEnd={value === max} onPress={() => go(value + 1)} />
      {isRight && <Icon name="check" className="fx-wheel-right" />}
    </div>
  );
}

function Turn({ icon, label, isCalling, isAtEnd, onPress }: { icon: 'plus' | 'minus'; label: string; isCalling: boolean; isAtEnd: boolean; onPress(): void }) {
  const press = usePress<HTMLButtonElement>(onPress);
  // The wheel itself listens to keys, so that these need no stop of their own.
  return (
    <button type="button" className="fx-turn" data-way={icon} aria-label={label} tabIndex={-1} data-calling={isCalling || undefined} data-end={isAtEnd || undefined} {...press}>
      <Icon name={icon} />
    </button>
  );
}

/** Which way the wheel has to turn. */
export const wayTo = (value: number, goal: number) => (value < goal ? 'up' : value > goal ? 'down' : null);
