import { useRouteError } from 'react-router';
import { Mascot } from '@zero1/art';
import { LANG_INFO, type Lang } from '@zero1/core';
import { LocaleProvider, useT } from '@zero1/i18n';
import { deviceLang } from '@zero1/runtime';
import { ToyButton } from '@zero1/ui';
import { K, S } from './strings.ts';

const reason = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

/** Shown instead of a screen that failed. The way out always works. */
export function ScreenFailed() {
  const error = useRouteError();
  const t = useT();
  console.error('A screen failed.', error);
  return (
    <main className="grid h-full place-items-center overflow-y-auto bg-sky p-6">
      <div className="grid max-w-lg justify-items-center gap-4 text-center">
        <Mascot who="zero" expression="surprised" className="w-52" />
        <h1 className="text-4xl">{t(K.oops)}</h1>
        <p className="text-xl">{t(K.oopsText)}</p>
        {/* A fresh start, because whatever broke may still be in memory. */}
        <ToyButton
          size="lg"
          icon="home"
          onClick={() => {
            location.hash = '#/';
            location.reload();
          }}
        >
          {t(K.goHome)}
        </ToyButton>
        <details className="text-sm text-ink-2" data-selectable>
          <summary>{t(S.details)}</summary>
          <code dir="ltr">{reason(error)}</code>
        </details>
      </div>
    </main>
  );
}

/** Shown when the app cannot even start, before there are settings. */
export function BootFailed({ error, lang = deviceLang() }: { error: unknown; lang?: Lang }) {
  document.documentElement.lang = lang;
  document.documentElement.dir = LANG_INFO[lang].dir;
  return (
    <LocaleProvider lang={lang}>
      <BootFailedText error={error} />
    </LocaleProvider>
  );
}

function BootFailedText({ error }: { error: unknown }) {
  const t = useT();
  return (
    <main className="grid h-full place-items-center bg-sky p-6">
      <div className="grid max-w-lg justify-items-center gap-4 text-center">
        <Mascot who="one" expression="thinking" className="w-44" />
        <h1 className="text-3xl">{t(S.bootFailed)}</h1>
        <p className="text-lg">{t(S.bootFailedText)}</p>
        <ToyButton size="lg" icon="refresh" onClick={() => location.reload()}>
          {t(S.tryAgain)}
        </ToyButton>
        <details className="text-sm text-ink-2" data-selectable>
          <summary>{t(S.details)}</summary>
          <code dir="ltr">{reason(error)}</code>
        </details>
      </div>
    </main>
  );
}
