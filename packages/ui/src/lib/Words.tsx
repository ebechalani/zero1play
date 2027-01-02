import { Children, type ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';

/** One or more Arabic words that stand together, with their marks. */
const ARABIC = /(\p{Script=Arabic}[\p{Script=Arabic}\p{M}]*(?:\s+\p{Script=Arabic}[\p{Script=Arabic}\p{M}]*)*)/u;

/**
 * Words in which Arabic ones may stand between others, such as "Hello مايا!". These keep the letters and the spaces
 * of Arabic. Otherwise the letters for dyslexia, which stand closer together, would squeeze them.
 */
export function Words({ children }: { children: ReactNode }): ReactNode {
  const { lang } = useLocale();
  if (lang === 'ar') return children;
  return Children.map(children, (part) => {
    if (typeof part !== 'string' || !ARABIC.test(part)) return part;
    return part.split(ARABIC).map((words, index) => (index % 2 === 1 ? <span key={index} lang="ar">{words}</span> : words));
  });
}
