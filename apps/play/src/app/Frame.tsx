import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { Icon } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { Lost } from './Lost.tsx';
import { News } from './News.tsx';
import { OpenedFiles } from './OpenedFiles.tsx';
import { Panels } from './Panels.tsx';
import { S } from './strings.ts';

/** What surrounds every screen: news, small settings, files from outside, and honest warnings. */
export function Frame() {
  const app = useApp();
  const t = useT();
  return (
    <div className="flex h-full flex-col print:block print:h-auto">
      {app.preview && (
        <p className="flex items-center justify-center gap-2 bg-purple-shade px-4 py-1.5 text-sm font-semibold text-white print:hidden">
          <Icon name="eye" />
          {t(S.preview)}. {t(S.previewText)}
        </p>
      )}
      {!app.durable && (
        <p className="flex items-center justify-center gap-2 bg-yellow px-4 py-1.5 text-sm font-semibold print:hidden">
          <Icon name="warning" />
          {t(S.notDurable)}
        </p>
      )}
      <div className="min-h-0 flex-1 print:block">
        <Suspense>
          <Outlet />
        </Suspense>
      </div>
      <Lost />
      <News />
      <Panels />
      <OpenedFiles />
    </div>
  );
}
