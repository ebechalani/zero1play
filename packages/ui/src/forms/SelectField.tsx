import type { ComponentProps } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { Field, type FieldTexts } from './Field.tsx';

export interface SelectOption<Value extends string = string> {
  value: Value;
  label: string;
  disabled?: boolean;
}
export interface SelectGroup<Value extends string = string> {
  /** Heading above the options. */
  label: string;
  options: readonly SelectOption<Value>[];
}

export interface SelectFieldProps<Value extends string> extends FieldTexts, Omit<ComponentProps<'select'>, 'value' | 'onChange' | 'size' | 'children'> {
  value: Value;
  onChange: (value: Value) => void;
  options: readonly (SelectOption<Value> | SelectGroup<Value>)[];
  icon?: IconName;
  size?: 'md' | 'lg';
}

/** One of many, in the native list of the device. For up to five short choices `Segmented` is quicker. */
export function SelectField<Value extends string>(props: SelectFieldProps<Value>) {
  const { label, help, error, optional, hideLabel, value, onChange, options, icon, size = 'md', className, ...rest } = props;
  return (
    <Field {...{ label, help, error, optional, hideLabel, className }}>
      {(control) => (
        <div className="z1-input z1-select" data-size={size}>
          {icon && <Icon name={icon} className="z1-input-icon" />}
          <select {...control} value={value} onChange={(event) => onChange(event.target.value as Value)} {...rest}>
            {options.map((entry) =>
              'options' in entry ? (
                <optgroup key={entry.label} label={entry.label}>
                  {entry.options.map(renderOption)}
                </optgroup>
              ) : (
                renderOption(entry)
              ),
            )}
          </select>
          <Icon name="chevron-down" className="z1-select-arrow" />
        </div>
      )}
    </Field>
  );
}

function renderOption({ value, label, disabled }: SelectOption) {
  return (
    <option key={value} value={value} disabled={disabled}>
      {label}
    </option>
  );
}
