import { useLocale } from '@zero1/i18n';
import { P, S } from './strings.ts';

/** How many things there are, and the way to see them in the library. */
export function Uses({ count, onShow }: { count: number; onShow(): void }) {
  const { t, tn } = useLocale();
  if (count === 0) return <span className="entry-uses">{t(S.notUsed)}</span>;
  return (
    <a className="entry-uses" href="#/library" title={t(S.showThere)} onClick={onShow}>
      {tn(P.things, count)}
    </a>
  );
}
