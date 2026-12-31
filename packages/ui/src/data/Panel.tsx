import type { ReactNode } from 'react';
import { cx } from '../lib/cx.ts';

export interface PanelProps {
  title?: ReactNode;
  description?: ReactNode;
  /** Buttons at the end of the title row. */
  actions?: ReactNode;
  children?: ReactNode;
  /** A quieter last row, for example with a link or a total. */
  footer?: ReactNode;
  /** Lets a table or a picture reach the edges. */
  flush?: boolean;
  className?: string;
}

/** A white card that holds one subject. */
export function Panel({ title, description, actions, children, footer, flush = false, className }: PanelProps) {
  return (
    <section className={cx('z1-panel', className)} data-flush={flush || undefined}>
      {(title || actions) && (
        <header className="z1-panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="z1-panel-actions">{actions}</div>}
        </header>
      )}
      {children !== undefined && children !== null && children !== false && <div className="z1-panel-body">{children}</div>}
      {footer && <footer className="z1-panel-foot">{footer}</footer>}
    </section>
  );
}
