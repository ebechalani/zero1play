import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { Field, type FieldTexts } from './Field.tsx';

export interface SliderProps extends FieldTexts {
  value: number;
  onChange(value: number): void;
  min: number;
  max: number;
  step?: number;
  /** The value in words: `(v) => t(S.minutes, { n: v })`. By default the plain number. */
  format?(value: number): string;
  /** Texts below the two ends. */
  ends?: readonly [string, string];
  /** A dot for every step. */
  dots?: boolean;
  disabled?: boolean;
  className?: string;
}

/** A value where the exact number matters less than the feeling, such as volume or speed. */
export function Slider({ value, onChange, min, max, step = 1, format, ends, dots = false, disabled, ...texts }: SliderProps) {
  const { n } = useLocale();
  const text = format ? format(value) : n(value);
  const steps = Math.round((max - min) / step);
  return (
    <Field aside={text} {...texts}>
      {(control) => (
        <>
          <span className="z1-slider" style={{ '--at': (value - min) / (max - min) } as CSSProperties} data-disabled={disabled || undefined}>
            <span className="z1-slider-track">
              <span className="z1-slider-fill" />
            </span>
            {dots && (
              <span className="z1-slider-dots">
                {Array.from({ length: steps + 1 }, (_, i) => (
                  <i key={i} data-on={min + i * step <= value || undefined} />
                ))}
              </span>
            )}
            <input
              {...control}
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              disabled={disabled}
              aria-valuetext={text}
              onChange={(event) => onChange(Number(event.target.value))}
            />
          </span>
          {ends && (
            <span className="z1-slider-ends" aria-hidden>
              <span>{ends[0]}</span>
              <span>{ends[1]}</span>
            </span>
          )}
        </>
      )}
    </Field>
  );
}
