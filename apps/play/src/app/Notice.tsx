import type { ReactNode } from 'react';
import { Mascot, type MascotProps } from '@zero1/art';
import { Plate } from '@zero1/ui';
import './notice.css';

interface NoticeProps extends Pick<MascotProps, 'who' | 'expression'> {
  title: string;
  text: string;
  /** The ways to go on, the best one first. */
  children: ReactNode;
  /** Small print for grown-ups. */
  details?: ReactNode;
}

/** A screen with nothing but one message for a child. */
export function Notice({ who, expression, title, text, children, details }: NoticeProps) {
  return (
    <main className="notice">
      <Mascot who={who} expression={expression} className="notice-mascot" />
      <div className="notice-words">
        <Plate level={1} color="yellow">
          {title}
        </Plate>
        <p>{text}</p>
        <div className="notice-ways">{children}</div>
        {details}
      </div>
    </main>
  );
}
