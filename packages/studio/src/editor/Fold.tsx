import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';

/** Things that are rarely needed, behind one line. */
export function Fold({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="ed-fold" open={open}>
      <summary>
        {label}
        <Icon name="chevron-down" />
      </summary>
      <div>{children}</div>
    </details>
  );
}
