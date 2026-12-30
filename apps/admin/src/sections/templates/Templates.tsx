import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useT } from '@zero1/i18n';
import { Button, IconButton, LinkButton, Tabs } from '@zero1/ui';
import { useItem, useItems } from '../../app/context.tsx';
import { S as APP } from '../../app/strings.ts';
import { History } from '../../parts/History.tsx';
import { useLeaveGuard, useSaveKey } from '../../parts/ItemPage.tsx';
import { Page } from '../../parts/Page.tsx';
import { KINDS, S as K } from '../../parts/strings.ts';
import { useSpot } from '../categories/spot.ts';
import { Levels } from './Levels.tsx';
import { S } from './strings.ts';
import { TemplateList } from './TemplateList.tsx';
import { LEVELS_ID, useLevels, type LevelsDraft } from './useLevels.ts';
import './templates.css';

type Part = 'templates' | 'levels';

export function Screen() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const part: Part = params.get('part') === 'levels' ? 'levels' : 'templates';
  const count = useItems('template').length;
  // The levels keep what was changed while somebody looks at the templates.
  const levels = useLevels();
  useLeaveGuard(levels.isDirty);
  useSpot(`templates-${part}`);
  return (
    <Page
      title={t(APP.templates)}
      description={t(part === 'levels' ? S.levelsText : S.templatesText)}
      actions={
        part === 'levels' ? (
          <LevelActions levels={levels} />
        ) : (
          <LinkButton variant="primary" icon="plus" href="#/templates/new">
            {t(S.add)}
          </LinkButton>
        )
      }
    >
      <Tabs
        label={t(S.parts)}
        value={part}
        onChange={(next: Part) => setParams(next === 'templates' ? {} : { part: next }, { replace: true })}
        tabs={[
          { id: 'templates', label: t(S.templates), icon: 'template', badge: count },
          { id: 'levels', label: t(KINDS.difficulty), icon: 'sliders' },
        ]}
      >
        {part === 'levels' ? <Levels {...levels} /> : <TemplateList />}
      </Tabs>
    </Page>
  );
}

function LevelActions({ levels }: { levels: LevelsDraft }) {
  const t = useT();
  const { isDirty, isSaving, save, reset } = levels;
  const [history, setHistory] = useState(false);
  const isSaved = useItem('difficulty', LEVELS_ID) !== undefined;
  useSaveKey(isDirty && !isSaving, save);
  return (
    <>
      {isSaved && <IconButton icon="history" label={t(K.history)} variant="secondary" onClick={() => setHistory(true)} />}
      <Button variant="primary" icon="save" aria-keyshortcuts="Control+S" title="Ctrl+S" disabled={!isDirty} loading={isSaving} onClick={() => void save()}>
        {t(K.save)}
      </Button>
      <History kind="difficulty" id={LEVELS_ID} open={history} onClose={() => setHistory(false)} onRestored={reset} />
    </>
  );
}
