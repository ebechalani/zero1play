import { useId, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { S } from '../strings.ts';

/** The texts around a control. Every field takes these. */
export interface FieldTexts {
  label: string;
  /** One sentence that helps to fill it in. An error takes its place. */
  help?: ReactNode;
  /** What is wrong and how to fix it. */
  error?: ReactNode;
  /** Adds "(optional)" to the label. */
  optional?: boolean;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
}

/** Put these on the control, so that label, help and error belong to it. */
export interface FieldControl {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

export interface FieldProps extends FieldTexts {
  /** At the end of the label row: a counter or the current value. Not for groups. */
  aside?: ReactNode;
  /** Several controls that answer one question, such as radio buttons. */
  group?: boolean;
  className?: string;
  children: ReactNode | ((control: FieldControl) => ReactNode);
}

/** Label, help and error around any control. */
export function Field({ label, help, error, optional = false, hideLabel = false, aside, group = false, className, children }: FieldProps) {
  const t = useT();
  const id = useId();
  const note = error || help;
  const control: FieldControl = { id, 'aria-describedby': note ? `${id}-note` : undefined, 'aria-invalid': error ? true : undefined };

  const name = (
    <>
      {label}
      {optional && <span className="z1-field-optional"> ({t(S.optional)})</span>}
    </>
  );
  const nameClass = cx('z1-field-label', hideLabel && 'sr-only');
  const content = (
    <>
      {typeof children === 'function' ? children(control) : children}
      {note && (
        <p id={`${id}-note`} className="z1-field-note" data-error={error ? '' : undefined} role={error ? 'alert' : undefined}>
          {error && <Icon name="error" />}
          <span>{note}</span>
        </p>
      )}
    </>
  );

  if (group) {
    return (
      <fieldset className={cx('z1-field', className)} aria-describedby={control['aria-describedby']}>
        <legend className={nameClass}>{name}</legend>
        {content}
      </fieldset>
    );
  }
  return (
    <div className={cx('z1-field', className)}>
      <div className="z1-field-top">
        <label id={`${id}-label`} htmlFor={id} className={nameClass}>
          {name}
        </label>
        {aside && <span className="z1-field-aside">{aside}</span>}
      </div>
      {content}
    </div>
  );
}
