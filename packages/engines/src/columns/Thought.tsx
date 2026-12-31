import { Fragment } from 'react';
import { useLocale } from '@zero1/i18n';
import { signsOf, type Thought } from './sum.ts';

export const MARK = { plus: '+', minus: '−', times: '×' };

/** A note with what there is to calculate in this column. */
export function ThoughtNote({ thought, isSolved }: { thought: Thought; isSolved: boolean }) {
  const { n } = useLocale();
  const { parts, total } = thought;
  const signs = signsOf(thought);
  return (
    <span className="cs-thought" dir="ltr">
      {parts.map((part, i) => (
        <Fragment key={i}>
          {signs[i] && <i>{MARK[signs[i]]}</i>}
          <b>{n(part)}</b>
        </Fragment>
      ))}
      <i>=</i>
      <b data-total={isSolved || undefined}>{isSolved ? n(total) : '?'}</b>
    </span>
  );
}
