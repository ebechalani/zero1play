import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { S } from '../strings.ts';
import { Field, type FieldTexts } from './Field.tsx';
import { InputBox } from './InputBox.tsx';

export interface NumberFieldProps extends FieldTexts {
  value: number;
  onChange(value: number): void;
  min?: number;
  max?: number;
  step?: number;
  /** Short text after the number, such as "min". */
  unit?: string;
  disabled?: boolean;
  className?: string;
}

/** Holding a stepper button repeats after a moment. */
const HOLD = 400;
const REPEAT = 80;

/** Understands western and Arabic digits, and both decimal signs. */
export function parseNumber(text: string): number | null {
  const plain = text
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[,٫]/, '.')
    .trim();
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : null;
}

/** A number with buttons for one more and one less. Arrow keys work too. */
export function NumberField(props: NumberFieldProps) {
  const { label, help, error, optional, hideLabel, value, onChange, min = -Infinity, max = Infinity, step = 1, unit, disabled = false, className } = props;
  const { t, n } = useLocale();
  /** What is being typed, while it is not a valid number yet. */
  const [draft, setDraft] = useState<string | null>(null);

  const fit = (next: number) => Math.min(max, Math.max(min, Number(next.toFixed(6))));
  const add = (steps: number) => {
    setDraft(null);
    const next = fit(value + steps * step);
    if (next !== value) onChange(next);
  };
  const type = (text: string) => {
    setDraft(text);
    const next = parseNumber(text);
    if (next !== null && next === fit(next)) onChange(next);
  };
  const finish = () => {
    const next = draft === null ? null : parseNumber(draft);
    setDraft(null);
    if (next !== null && fit(next) !== value) onChange(fit(next));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
    if (steps) {
      event.preventDefault();
      add(steps);
    } else if (event.key === 'Enter') finish();
  };

  return (
    <Field {...{ label, help, error, optional, hideLabel, className }}>
      {(control) => (
        <InputBox className="z1-number">
          <Stepper icon="minus" label={t(S.decrease)} disabled={disabled || value <= min} onStep={() => add(-1)} />
          <span className="z1-number-value">
            <input
              {...control}
              type="text"
              inputMode={Number.isInteger(step) ? 'numeric' : 'decimal'}
              role="spinbutton"
              autoComplete="off"
              aria-valuenow={value}
              aria-valuemin={Number.isFinite(min) ? min : undefined}
              aria-valuemax={Number.isFinite(max) ? max : undefined}
              aria-valuetext={unit && `${value} ${unit}`}
              disabled={disabled}
              value={draft ?? n(value)}
              onChange={(event) => type(event.target.value)}
              onFocus={(event) => event.target.select()}
              onBlur={finish}
              onKeyDown={onKeyDown}
            />
            {unit && <span className="z1-input-unit">{unit}</span>}
          </span>
          <Stepper icon="plus" label={t(S.increase)} disabled={disabled || value >= max} onStep={() => add(1)} />
        </InputBox>
      )}
    </Field>
  );
}

function Stepper({ icon, label, disabled, onStep }: { icon: 'plus' | 'minus'; label: string; disabled: boolean; onStep(): void }) {
  const [held, setHeld] = useState(false);
  const step = useEffectEvent(onStep);
  /** The press already counted, so the click that follows it must not. */
  const counted = useRef(false);

  useEffect(() => {
    if (!held || disabled) return;
    let timer = window.setTimeout(function again() {
      step();
      timer = window.setTimeout(again, REPEAT);
    }, HOLD);
    return () => window.clearTimeout(timer);
  }, [held, disabled]);

  return (
    <button
      type="button"
      // The arrow keys of the input do the same, so Tab can pass by.
      tabIndex={-1}
      className="z1-input-button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        counted.current = true;
        setHeld(true);
        onStep();
      }}
      onPointerUp={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onClick={() => {
        if (!counted.current) onStep();
        counted.current = false;
      }}
    >
      <Icon name={icon} />
    </button>
  );
}
