import type { ComponentProps } from 'react';
import { cx } from '../lib/cx.ts';

/** The frame around an input. A press on the icon, the unit or the edge goes to the input as well. */
export function InputBox({ className, ...rest }: ComponentProps<'div'>) {
  return (
    <div
      className={cx('z1-input', className)}
      onMouseDown={(event) => {
        if (event.target instanceof Element && event.target.closest('button, input, textarea, select')) return;
        // Otherwise the browser would take the focus away again.
        event.preventDefault();
        event.currentTarget.querySelector<HTMLElement>('input, textarea')?.focus();
      }}
      {...rest}
    />
  );
}
