import { useSearchParams } from 'react-router';
import { useLocale } from '@zero1/i18n';
import { Tabs } from '@zero1/ui';
import { S } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { EarlierReleases } from './EarlierReleases.tsx';
import { NextRelease } from './NextRelease.tsx';
import './releases.css';
import { R } from './strings.ts';
import { useFromTop } from './useFromTop.ts';
import { useNextRelease } from './useNextRelease.ts';

export function Screen() {
  const { t, n } = useLocale();
  const [params, setParams] = useSearchParams();
  const next = useNextRelease();
  const part = params.get('part') === 'earlier' ? 'earlier' : 'next';
  useFromTop(part);
  return (
    <Page title={t(S.releases)} description={t(R.about)}>
      <Tabs
        label={t(R.parts)}
        value={part}
        onChange={(id) => setParams(id === 'earlier' ? { part: id } : {}, { replace: true })}
        tabs={[
          { id: 'next', label: t(R.next), icon: 'publish', badge: next.count > 0 ? n(next.count) : undefined },
          { id: 'earlier', label: t(R.earlier), icon: 'history' },
        ]}
      >
        {part === 'next' ? <NextRelease next={next} /> : <EarlierReleases />}
      </Tabs>
    </Page>
  );
}
