import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { SIGN, type Step } from './stones.ts';
import { S } from './strings.ts';

/** How wide a sum is written, so that long ones shrink. */
const emsOf = ({ a, b, result }: Step) => 3.2 + 0.62 * `${a}${b}${result}`.length;

/** The sums so far, one plate for each of them. Above it lies a note when there is something to say. */
export function Way({ steps, count, columns, note }: { steps: readonly Step[]; count: number; columns: number; note: string | null }) {
  const { t, n } = useLocale();
  return (
    <div className="rc-way">
      <ol dir="ltr" aria-label={t(S.way)} data-hidden={note !== null || undefined} style={{ '--columns': columns } as CSSProperties}>
        {Array.from({ length: count }, (_, i) => {
          const step = steps[i];
          return step ? (
            <li key={i} data-done style={{ '--ems': emsOf(step) } as CSSProperties}>
              <span aria-label={t(S.equals, { a: n(step.a), sign: t(S[step.sign]), b: n(step.b), n: n(step.result) })} role="img">
                {n(step.a)} <i>{SIGN[step.sign]}</i> {n(step.b)} <i>=</i> <b>{n(step.result)}</b>
              </span>
            </li>
          ) : (
            <li key={i} aria-hidden />
          );
        })}
      </ol>
      {note !== null && <p><span key={note} className="rc-note">{note}</span></p>}
    </div>
  );
}
