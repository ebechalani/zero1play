import { useState, type ComponentProps, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { CHARACTERS_LEFT, S } from '../strings.ts';
import { Field, type FieldTexts } from './Field.tsx';
import { GrowingText } from './GrowingText.tsx';
import { InputBox } from './InputBox.tsx';

type Native<Tag extends 'input' | 'textarea' | 'select'> = Omit<ComponentProps<Tag>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'children'>;

export interface TextFieldProps extends FieldTexts, Native<'input'> {
  value: string;
  onChange(value: string): void;
  icon?: IconName;
  /** Short text after the input, such as a unit. */
  unit?: string;
  /** A control inside the field, after the text. */
  end?: ReactNode;
  size?: 'md' | 'lg';
}

/** One line of text. With `type="password"` it gets a button to look at what was typed. */
export function TextField(props: TextFieldProps) {
  const { label, help, error, optional, hideLabel, value, onChange, icon, unit, end, size = 'md', type = 'text', className, ...rest } = props;
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  const secret = type === 'password';
  return (
    <Field {...{ label, help, error, optional, hideLabel, className }} aside={<CharactersLeft value={value} max={rest.maxLength} />}>
      {(control) => (
        <InputBox data-size={size}>
          {icon && <Icon name={icon} className="z1-input-icon" />}
          <input
            {...control}
            type={secret && visible ? 'text' : type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            {...rest}
          />
          {unit && <span className="z1-input-unit">{unit}</span>}
          {end}
          {secret && (
            <button type="button" className="z1-input-button" aria-label={t(visible ? S.hidePassword : S.showPassword)} onClick={() => setVisible(!visible)}>
              <Icon name={visible ? 'eye-off' : 'eye'} />
            </button>
          )}
        </InputBox>
      )}
    </Field>
  );
}

export interface TextAreaProps extends FieldTexts, Native<'textarea'> {
  value: string;
  onChange(value: string): void;
}

/** Several lines of text. Grows with its content. */
export function TextArea({ label, help, error, optional, hideLabel, value, onChange, rows = 3, className, ...rest }: TextAreaProps) {
  return (
    <Field {...{ label, help, error, optional, hideLabel, className }} aside={<CharactersLeft value={value} max={rest.maxLength} />}>
      {(control) => (
        <GrowingText
          {...control}
          className="z1-input z1-textarea"
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          {...rest}
        />
      )}
    </Field>
  );
}

/** Speaks up only when the limit comes close. */
export function CharactersLeft({ value, max }: { value: string; max: number | undefined }) {
  const { tn } = useLocale();
  if (!max || value.length < max * 0.8) return null;
  return <span aria-live="polite">{tn(CHARACTERS_LEFT, max - value.length)}</span>;
}

export interface SearchFieldProps extends Native<'input'> {
  /** Name of the field for screen readers. Also the placeholder, unless there is one. */
  label?: string;
  value: string;
  onChange(value: string): void;
  size?: 'md' | 'lg';
}

/** Search as you type. Escape or the cross clears it. */
export function SearchField({ label, value, onChange, size = 'md', className, placeholder, ...rest }: SearchFieldProps) {
  const { t } = useLocale();
  const name = label ?? t(S.search);
  return (
    <InputBox role="search" className={cx('z1-search', className)} data-size={size}>
      <Icon name="search" className="z1-input-icon" />
      <input
        type="search"
        aria-label={name}
        placeholder={placeholder ?? name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !value) return;
          // Only the text goes away, not the dialog around it.
          event.preventDefault();
          event.stopPropagation();
          onChange('');
        }}
        {...rest}
      />
      {value && (
        <button
          type="button"
          className="z1-input-button"
          aria-label={t(S.clear)}
          onClick={(event) => {
            onChange('');
            event.currentTarget.parentElement?.querySelector('input')?.focus();
          }}
        >
          <Icon name="close" />
        </button>
      )}
    </InputBox>
  );
}
