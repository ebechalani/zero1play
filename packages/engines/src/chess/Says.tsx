import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';

/** A few words on the board, where they hide nothing that matters. */
export function Says({ where, children }: { where: 'top' | 'bottom'; children: ReactNode }) {
  const { lang, dir } = useLocale();
  return (
    <p className="ch-says" data-where={where} lang={lang} dir={dir}>
      {children}
    </p>
  );
}
