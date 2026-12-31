import { Fragment } from 'react';
import { useLocale } from '@zero1/i18n';
import type { Thought } from './sum.ts';

export const MARK = { plus: '+', minus: '−', times: '×' };

/** A note with what there is to calculate in this column. */
export function ThoughtNote({ thought: { sign, parts, total }, isSolved }: { thought: Thought; isSolved: boolean }) {
  const { n } = useLocale();
  return (
    <span className="cs-thought" dir="ltr">
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <i>{sign === 'times' && i === 2 ? MARK.plus : MARK[sign]}</i>}
          <b>{n(part)}</b>
        </Fragment>
      ))}
      <i>=</i>
      <b data-total={isSolved || undefined}>{isSolved ? n(total) : '?'}</b>
    </span>
  );
}
