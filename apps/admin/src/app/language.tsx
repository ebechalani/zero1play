import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LANG_INFO, LANGS, type Lang } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';

const KEY = 'zero1-admin.lang';
const LanguageContext = createContext<{ setLang(lang: Lang): void } | null>(null);

function firstLang(): Lang {
  const known = (code: string | null | undefined): code is Lang => LANGS.includes(code as Lang);
  const saved = localStorage.getItem(KEY);
  return known(saved) ? saved : (navigator.languages.map((tag) => tag.slice(0, 2)).find(known) ?? 'en');
}

/** The language of the portal. This computer remembers it. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState(firstLang);
  useEffect(() => {
    localStorage.setItem(KEY, lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = LANG_INFO[lang].dir;
  }, [lang]);
  const value = useMemo(() => ({ setLang }), []);
  return (
    <LanguageContext value={value}>
      {/* Administrators read Arabic without vowel marks. */}
      <LocaleProvider lang={lang} tashkeel={false}>
        {children}
      </LocaleProvider>
    </LanguageContext>
  );
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage needs a LanguageProvider above it.');
  return value;
}
