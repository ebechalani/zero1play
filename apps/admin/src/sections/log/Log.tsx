import { useSearchParams } from 'react-router';
import { useLocale } from '@zero1/i18n';
import { Tabs } from '@zero1/ui';
import { S } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { useFromTop } from '../releases/useFromTop.ts';
import { Deleted } from './Deleted.tsx';
import { Events } from './Events.tsx';
import './log.css';
import { Storage } from './Storage.tsx';
import { L } from './strings.ts';

const PARTS = ['events', 'deleted', 'storage'] as const;
type Part = (typeof PARTS)[number];

export function Screen() {
  const { t } = useLocale();
  const [params, setParams] = useSearchParams();
  const part: Part = PARTS.find((id) => id === params.get('part')) ?? 'events';
  useFromTop(part);
  return (
    <Page title={t(S.log)} description={t(L.about)}>
      <Tabs
        label={t(L.parts)}
        value={part}
        onChange={(id) => setParams(id === 'events' ? {} : { part: id }, { replace: true })}
        tabs={[
          { id: 'events', label: t(L.events), icon: 'history' },
          { id: 'deleted', label: t(L.deleted), icon: 'trash' },
          { id: 'storage', label: t(L.storage), icon: 'storage' },
        ]}
      >
        {part === 'events' ? <Events /> : part === 'deleted' ? <Deleted /> : <Storage />}
      </Tabs>
    </Page>
  );
}
