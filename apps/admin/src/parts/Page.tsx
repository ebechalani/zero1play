import type { ReactNode } from 'react';
import { cx } from '@zero1/ui';

export interface PageProps {
  title: string;
  /** What this section is for, in one sentence. */
  description?: ReactNode;
  /** Buttons at the end of the head. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** A section of the portal: its name, what can be done here, and the content. */
export function Page({ title, description, actions, children, className }: PageProps) {
  return (
    <div className={cx('page', className)}>
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
