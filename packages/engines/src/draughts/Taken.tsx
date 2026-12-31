import { Drawing } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { other, type Side } from '../kit/match/rules.ts';
import { DISCS } from './drawings.ts';
import { S } from './strings.ts';

/** What a side has taken: a row of small pieces, and on a phone one of them with a number. Taken pieces fly here. */
export function Taken({ by, count }: { by: Side; count: number }) {
  const { t, n } = useLocale();
  const svg = DISCS[other(by)];
  return (
    <span className="dr-taken" data-tray={other(by)} data-empty={count === 0 || undefined} role="img" aria-label={t(S.taken, { n: n(count) })}>
      <span className="dr-taken-row">
        {Array.from({ length: count }, (_, i) => (
          <Drawing key={i} svg={svg} />
        ))}
      </span>
      <span className="dr-taken-sum" aria-hidden="true">
        <Drawing svg={svg} />
        <b key={count}>{n(count)}</b>
      </span>
    </span>
  );
}
