import { useId, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx.ts';
import { firstStop, inSelectList, loopFocus } from '../lib/dom.ts';
import { extend, type Trigger } from '../lib/extend.ts';
import { Floating, type Align, type Side } from '../lib/Floating.tsx';

export interface PopoverProps {
  /** The button that opens it. */
  trigger: Trigger;
  /** Name of the box for screen readers. */
  label: string;
  side?: Side;
  align?: Align;
  /** The content, or a function that receives `close`. */
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
}

/** A small panel next to its button, for a few options that need no dialog. */
export function Popover({ trigger, label, side = 'bottom', align = 'center', children, className }: PopoverProps) {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => {
    anchor?.focus({ preventScroll: true });
    setAnchor(null);
  };
  return (
    <>
      {extend(trigger, {
        'aria-haspopup': 'dialog',
        'aria-expanded': anchor !== null,
        'aria-controls': anchor ? id : undefined,
        onClick: (event) => setAnchor(anchor ? null : event.currentTarget),
      })}
      {anchor && (
        <Floating
          id={id}
          anchor={anchor}
          side={side}
          align={align}
          takeFocus={firstStop}
          role="dialog"
          aria-label={label}
          className={cx('z1-popover', className)}
          onOutside={() => setAnchor(null)}
          onKeyDown={(event) => {
            if (event.defaultPrevented || inSelectList(event) || (event.key !== 'Escape' && event.key !== 'Tab')) return;
            event.stopPropagation();
            if (event.key === 'Tab') return loopFocus(event, event.currentTarget);
            event.preventDefault();
            close();
          }}
        >
          {typeof children === 'function' ? children(close) : children}
        </Floating>
      )}
    </>
  );
}
