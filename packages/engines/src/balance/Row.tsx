// The numbers in their order. What was found stands there; what comes later has to be found out.
import { useLocale, useT } from '@zero1/i18n';
import { S } from './strings.ts';

/** `shown` is how many of them everybody can read from the beginning. */
export function Row({ row, found, shown, size, perLine }: { row: readonly number[]; found: number; shown: number; size: number; perLine: number }) {
  const t = useT();
  const { n } = useLocale();
  return (
    <ol className="bl-row" dir="ltr" aria-label={t(S.order)} style={{ '--bead': `${size}px`, '--line': `${perLine}` } as Record<string, string>}>
      {row.map((value, i) => {
        const isKnown = i < Math.max(shown, found);
        return (
          <li key={value} data-found={i < found || undefined} data-next={i === found || undefined} data-long={value > 99 ? 3 : value > 9 ? 2 : undefined}>
            {isKnown ? n(value) : <span className="sr-only">{t(S.hidden)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
