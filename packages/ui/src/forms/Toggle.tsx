import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../lib/cx.ts';

interface SwitchTexts {
  label: string;
  help?: ReactNode;
  checked: boolean;
  onChange(checked: boolean): void;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
}
type NativeCheckbox = Omit<ComponentProps<'input'>, 'type' | 'checked' | 'onChange' | 'children' | 'size'>;

export interface ToggleProps extends SwitchTexts, NativeCheckbox {
  /** Puts the switch at the end of a full-width row, for lists of settings. */
  row?: boolean;
}

/** On or off, with an effect right away. The knob is a Zero when it is off and a One when it is on. */
export function Toggle({ label, help, checked, onChange, hideLabel = false, row = false, className, ...rest }: ToggleProps) {
  const id = useId();
  return (
    <label className={cx('z1-choice', className)} data-row={row || undefined}>
      <input
        type="checkbox"
        role="switch"
        className="z1-toggle"
        aria-labelledby={`${id}-label`}
        aria-describedby={help ? `${id}-help` : undefined}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        {...rest}
      />
      <ChoiceText id={id} label={label} help={help} hideLabel={hideLabel} />
    </label>
  );
}

export interface CheckboxProps extends SwitchTexts, NativeCheckbox {
  /** Some, but not all, of the things below it are on. */
  mixed?: boolean;
}

/** Yes or no in a form, or one of several things that can be chosen together. */
export function Checkbox({ label, help, checked, onChange, hideLabel = false, mixed = false, className, ...rest }: CheckboxProps) {
  const id = useId();
  return (
    <label className={cx('z1-choice', className)}>
      <input
        type="checkbox"
        className="z1-check"
        aria-labelledby={`${id}-label`}
        aria-describedby={help ? `${id}-help` : undefined}
        ref={(box) => {
          if (box) box.indeterminate = mixed;
        }}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        {...rest}
      />
      <ChoiceText id={id} label={label} help={help} hideLabel={hideLabel} />
    </label>
  );
}

function ChoiceText({ id, label, help, hideLabel }: { id: string; label: string; help: ReactNode; hideLabel: boolean }) {
  return (
    <span className={cx('z1-choice-text', hideLabel && 'sr-only')}>
      <span id={`${id}-label`}>{label}</span>
      {help && <small id={`${id}-help`}>{help}</small>}
    </span>
  );
}
