import { Fragment } from 'react';
import { cx } from '../lib/cx.ts';

/** A keyboard shortcut: `<Kbd keys="Ctrl+Shift+Z" />`. Always reads from left to right, like a keyboard. */
export function Kbd({ keys, className }: { keys: string; className?: string }) {
  return (
    <span dir="ltr" className={cx('z1-keys', className)}>
      {keys.split('+').map((key, i) => (
        <Fragment key={key}>
          {i > 0 && <span className="sr-only">+</span>}
          <kbd>{key}</kbd>
        </Fragment>
      ))}
    </span>
  );
}
