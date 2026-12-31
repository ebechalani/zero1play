import { useRouteError } from 'react-router';
import { Mascot } from '@zero1/art';
import { LANG_INFO, type Lang } from '@zero1/core';
import { LocaleProvider, useT } from '@zero1/i18n';
import { deviceLang } from '@zero1/runtime';
import { RoundButton, ToyButton, type NotLoadedProps } from '@zero1/ui';
import { useGo } from './navigation.ts';
import { Notice } from './Notice.tsx';
import { paths } from './paths.ts';
import { K, S } from './strings.ts';

const reason = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

/** Shown instead of a screen that failed. The way out always works. */
export function ScreenFailed() {
  const error = useRouteError();
  const t = useT();
  console.error('A screen failed.', error);
  return (
    <Notice
      who="zero"
      expression="surprised"
      title={t(K.oops)}
      text={t(K.oopsText)}
      details={
        <details className="text-sm text-ink-2" data-selectable>
          <summary>{t(S.details)}</summary>
          <code dir="ltr">{reason(error)}</code>
        </details>
      }
    >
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
    </Notice>
  );
}

/** Shown instead of a screen whose code did not arrive. */
export function ScreenNotLoaded({ onRetry, isTrying }: NotLoadedProps) {
  const t = useT();
  const go = useGo();
  return (
    <Notice who="one" expression="thinking" title={t(K.notHere)} text={t(K.notHereText)}>
      <ToyButton size="lg" icon="refresh" loading={isTrying} onClick={onRetry}>
        {t(K.tryAgain)}
      </ToyButton>
      <RoundButton size="lg" color="white" icon="home" label={t(K.goHome)} onClick={(event) => void go(paths.home, { origin: event, direction: 'out' })} />
    </Notice>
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
