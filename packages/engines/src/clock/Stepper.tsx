import { createContext, useContext, useEffect, useEffectEvent, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Icon } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

/** Milliseconds until a button that is held down goes on by itself, and from one step to the next. */
const HOLD = 480;
const AGAIN = 130;
/** Milliseconds within which a second digit belongs to the first one. */
const TOGETHER = 1200;

/** The number that has the focus takes the digits that somebody types. The table hears them. */
export const TypingInto = createContext<RefObject<((digit: number) => void) | null>>({ current: null });

export interface StepperProps {
  tone: 'hour' | 'minute';
  /** Buttons above and below, or on both sides. */
  isUpright?: boolean;
  label: string;
  value: number;
  /** What a screen reader says instead of the bare number. */
  valueText: string;
  max: number;
  onStep(by: number): void;
  /** For numbers that can be typed as well. */
  onType?(value: number): void;
  /** This button beckons. */
  calling?: number;
  isStill: boolean;
  children: ReactNode;
}

/** Plus and minus around something that turns. It goes round and round. Arrow keys do the same. */
export function Stepper({ tone, isUpright = false, label, value, valueText, max, onStep, onType, calling = 0, isStill, children }: StepperProps) {
  const typing = useContext(TypingInto);
  const typed = useRef({ at: -Infinity, digit: 0 });
  const write = useEffectEvent((digit: number) => {
    if (!onType || isStill) return;
    const now = performance.now();
    const both = typed.current.digit * 10 + digit;
    onType(now - typed.current.at < TOGETHER && both <= max ? both : Math.min(digit, max));
    typed.current = { at: now, digit };
  });
  const middle = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = middle.current!;
    const take = (digit: number) => write(digit);
    const onFocus = () => (typing.current = take);
    const onBlur = () => (typing.current = null);
    element.addEventListener('focus', onFocus);
    element.addEventListener('blur', onBlur);
    return () => {
      element.removeEventListener('focus', onFocus);
      element.removeEventListener('blur', onBlur);
      if (typing.current === take) typing.current = null;
    };
  }, [typing]);
  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (!by || isStill) return;
    onStep(by);
    event.preventDefault();
  };
  const button = (by: 1 | -1) => <Turn by={by} isCalling={calling === by} isStill={isStill} onStep={onStep} />;
  return (
    <div className="ck-stepper" data-tone={tone} data-upright={isUpright || undefined} role="group" aria-label={label} dir="ltr">
      {button(isUpright ? 1 : -1)}
      <div
        className="ck-value" role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={value} aria-valuetext={valueText} aria-valuemin={0} aria-valuemax={max}
        aria-readonly={isStill || undefined} onKeyDown={onKeyDown} ref={middle}
      >
        {children}
      </div>
      {button(isUpright ? -1 : 1)}
    </div>
  );
}

function Turn({ by, isCalling, isStill, onStep }: { by: 1 | -1; isCalling: boolean; isStill: boolean; onStep(by: number): void }) {
  const { t } = useLocale();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const steps = useRef(0);
  const again = useEffectEvent(() => {
    if (isStill) return;
    steps.current++;
    onStep(by);
    timer.current = setTimeout(again, AGAIN);
  });
  useEffect(() => () => clearTimeout(timer.current), []);
  // The end of a long press is no press.
  const press = usePress<HTMLButtonElement>(() => steps.current === 0 && !isStill && onStep(by));
  const stop = () => clearTimeout(timer.current);
  // Keys turn the thing in the middle, so that the buttons need no stop of their own.
  return (
    <button
      type="button"
      className="ck-turn"
      tabIndex={-1}
      aria-label={t(by > 0 ? S.more : S.less)}
      data-calling={isCalling || undefined}
      onPointerDown={() => {
        steps.current = 0;
        stop();
        timer.current = setTimeout(again, HOLD);
      }}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={press.onClick}
      onPointerUp={(event) => {
        stop();
        press.onPointerUp(event);
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <Icon name={by > 0 ? 'plus' : 'minus'} />
    </button>
  );
}
