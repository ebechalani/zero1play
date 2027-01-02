import { useId, type CSSProperties, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { langOf } from '@zero1/i18n';
import { Field, type FieldTexts } from './Field.tsx';

export interface Choice<Value extends string = string> {
  value: Value;
  label: string;
  icon?: IconName;
  disabled?: boolean;
}

export interface CardChoice<Value extends string = string> extends Choice<Value> {
  description?: ReactNode;
  /** A picture above the label, instead of an icon. */
  picture?: ReactNode;
}

interface ChoiceFieldProps<Value extends string, Option> extends FieldTexts {
  /** Null while nothing is chosen. */
  value: Value | null;
  /** A property and not a method, so that a state setter fits: `onChange={setLevel}`. */
  onChange: (value: Value) => void;
  options: readonly Option[];
  disabled?: boolean;
  className?: string;
}

export interface RadioCardsProps<Value extends string> extends ChoiceFieldProps<Value, CardChoice<Value>> {
  /** Cards next to each other when there is room. Default 1. */
  columns?: 1 | 2 | 3 | 4;
}

/** One choice out of a few that need a picture or an explanation. */
export function RadioCards<Value extends string>({ value, onChange, options, disabled, columns = 1, ...texts }: RadioCardsProps<Value>) {
  const name = useId();
  return (
    <Field group {...texts}>
      <div className="z1-cards" style={{ '--columns': columns } as CSSProperties}>
        {options.map((option) => (
          <label key={option.value} className="z1-card" data-picture={option.picture ? '' : undefined}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              disabled={disabled || option.disabled}
              onChange={() => onChange(option.value)}
            />
            {option.picture && <span className="z1-card-picture">{option.picture}</span>}
            {!option.picture && option.icon && (
              <span className="z1-card-icon">
                <Icon name={option.icon} />
              </span>
            )}
            <span className="z1-card-text">
              <span>{option.label}</span>
              {option.description && <small>{option.description}</small>}
            </span>
            <span className="z1-card-mark" aria-hidden>
              <Icon name="check" />
            </span>
          </label>
        ))}
      </div>
    </Field>
  );
}

export interface SegmentedProps<Value extends string> extends ChoiceFieldProps<Value, Choice<Value> & { hideLabel?: boolean }> {
  size?: 'sm' | 'md';
  /** The words are long: on a phone they stand below each other. */
  long?: boolean;
}

/** One choice out of two to five short ones, all in view. */
export function Segmented<Value extends string>({ value, onChange, options, disabled, size = 'md', long, className, ...texts }: SegmentedProps<Value>) {
  const name = useId();
  const at = options.findIndex((option) => option.value === value);
  return (
    <Field group className={className} {...texts}>
      <div className="z1-segmented" data-size={size} data-long={long || undefined} style={{ '--count': options.length, '--at': at } as CSSProperties}>
        {at !== -1 && <span className="z1-segmented-thumb" />}
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              disabled={disabled || option.disabled}
              onChange={() => onChange(option.value)}
            />
            {option.icon && <Icon name={option.icon} />}
            <span dir="auto" lang={langOf(option.label)} className={option.hideLabel ? 'sr-only' : undefined}>
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </Field>
  );
}
