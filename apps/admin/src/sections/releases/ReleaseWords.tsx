import { useState } from 'react';
import { Mascot } from '@zero1/art';
import { LANG_INFO, pickText, type Lang, type LocalizedText } from '@zero1/core';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { Button, LocalizedField, Panel } from '@zero1/ui';
import type { Words } from './suggestions.ts';
import { APP, R } from './strings.ts';

const KEY = 'zero1-release-words';

/** The words for a release. What somebody has typed is still there after the page was loaded again. */
export function useWords(release: number | undefined, suggestion: Words) {
  const [written, setWritten] = useState<{ release: number; words: Words } | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null') as { release: number; words: Words } | null;
    } catch {
      return null;
    }
  });
  const own = written && written.release === release ? written.words : null;
  const write = (words: Words | null) => {
    const next = words && release !== undefined ? { release, words } : null;
    setWritten(next);
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  };
  return { words: own ?? suggestion, isOwn: own !== null, write };
}

export function ReleaseWords({ words, isOwn, onChange, onSuggest }: { words: Words; isOwn: boolean; onChange(words: Words): void; onSuggest(): void }) {
  const { t, lang: portalLang } = useLocale();
  const [lang, setLang] = useState<Lang>(portalLang);
  return (
    <Panel
      title={t(R.words)}
      description={t(R.wordsText)}
      className="release-words"
      actions={
        isOwn && (
          <Button size="sm" variant="quiet" icon="undo" onClick={onSuggest}>
            {t(R.suggest)}
          </Button>
        )
      }
    >
      <LocalizedField label={t(R.title)} help={t(R.titleHelp)} value={words.title} maxLength={80} lang={lang} onLang={setLang} onChange={(title) => onChange({ ...words, title })} />
      <NewsPreview title={words.title} lang={lang} />
      <LocalizedField label={t(R.notes)} help={t(R.notesHelp)} multiline rows={4} value={words.notes} maxLength={600} lang={lang} onLang={setLang} onChange={(notes) => onChange({ ...words, notes })} />
    </Panel>
  );
}

/** The card that children will see at the edge of their screen. */
export function NewsPreview({ title, lang }: { title: LocalizedText; lang: Lang }) {
  const { t } = useLocale();
  return (
    <figure className="news-preview" aria-label={t(R.asInApp)}>
      <Mascot who="zero" expression="happy" still />
      <LocaleProvider lang={lang} tashkeel>
        <blockquote lang={lang} dir={LANG_INFO[lang].dir}>
          <News title={pickText(title, lang)} />
        </blockquote>
      </LocaleProvider>
    </figure>
  );
}

function News({ title }: { title: string }) {
  const { t } = useLocale();
  return (
    <>
      <strong>{t(APP.newAdventures)}</strong>
      {title && <span>{title}</span>}
    </>
  );
}
