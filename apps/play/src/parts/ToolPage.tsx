import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { cx, RoundButton } from '@zero1/ui';
import { K } from '../app/strings.ts';
import './tool-page.css';

export interface ToolPageProps {
  title: string;
  onBack(origin: Element): void;
  /** Goes to the home screen, not only one step back. */
  home?: boolean;
  /** Buttons at the end of the head. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** The frame of the screens for grown-ups: the way back, the title, and what can be done here. */
export function ToolPage({ title, onBack, home = false, actions, children, className }: ToolPageProps) {
  const { t } = useLocale();
  return (
    <main className={cx('tool-page', className)}>
      <header className="tool-head">
        <RoundButton icon={home ? 'home' : 'back'} label={t(home ? K.goHome : K.back)} color="white" onClick={(event) => onBack(event.currentTarget)} />
        <h1>{title}</h1>
        {actions && <div className="tool-actions">{actions}</div>}
      </header>
      {children}
    </main>
  );
}
