import { useMemo, useState } from 'react';
import { newId, type Difficulty, type Template } from '@zero1/core';
import { copyTitle } from '@zero1/core/magic/titles.ts';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { LocalizedField, Panel, SelectField, Toggle } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { GROUPS, S as A } from '../activities/strings.ts';
import { useAddDraft } from '../activities/Studio.tsx';
import { useFresh } from '../activities/useFresh.ts';
import { useNeeds } from '../categories/useNeeds.ts';
import { useFromTop } from '../library/shelf.ts';
import { S as T } from '../themes/strings.ts';
import { GameField, PresetFields } from './PresetFields.tsx';
import { settingsOf } from './presets.ts';
import { S } from './strings.ts';
import { TryGame } from './TryGame.tsx';
import './templates.css';

export function Screen() {
  const address = useItemId('template');
  return <TemplatePage key={address.id} {...address} />;
}

/** New ones go to the end of the list. */
const useLastPlace = () => 1 + Math.max(-1, ...useItems('template').map(({ data }) => data.order));

function TemplatePage({ id, isNew }: { id: string; isNew: boolean }) {
  const { engines } = useWorkspace();
  const order = useLastPlace();
  const create = (): Template => ({ id, engineId: 'memory', name: {}, description: {}, group: 'matching', preset: {}, enabled: true, order });
  const draft = useDraft('template', id, isNew ? create : undefined);
  return draft && engines[draft.data.engineId] ? <TemplateEditor draft={draft} /> : <NotFound back="/templates" />;
}

function TemplateEditor({ draft: whole }: { draft: Draft<'template'> }) {
  const { t } = useLocale();
  const { draft, isAsked } = useNeeds(whole, t(whole.data.name).trim() !== '');
  const { data, change, isDirty } = draft;
  const { catalog } = useLibrary();
  const engine = useWorkspace().engines[data.engineId];
  const usual = useMemo(() => settingsOf(engine, catalog.difficulty), [engine, catalog.difficulty]);
  const now = useMemo(() => settingsOf(engine, catalog.difficulty, data.preset), [engine, catalog.difficulty, data.preset]);
  const [level, setLevel] = useState<Difficulty>(1);
  const addDraft = useAddDraft();
  const order = useLastPlace();
  const copy = (): Template => ({ ...data, id: newId('template'), name: copyTitle(data.name), order });
  const name = t(data.name);
  useFresh(whole);
  useFromTop();
  return (
    <ItemPage
      draft={draft}
      back="/templates"
      title={name || t(S.add)}
      className="stage-page"
      menu={whole.saved && [{ label: t(A.duplicate), icon: 'duplicate', onSelect: () => void addDraft('template', copy(), !isDirty) }]}
      aside={
        <Panel title={t(S.offers)}>
          <Toggle row label={t(S.offered)} help={t(S.offeredHelp)} checked={data.enabled} onChange={(enabled) => change({ enabled })} />
        </Panel>
      }
    >
      <Panel title={t(S.preview)} description={t(T.previewText)} className="stage-panel">
        <TryGame engine={engine} settings={now} level={level} template={data} />
        <div className="stage-side">
          <GameField draft={draft} />
          <PresetFields key={data.engineId} draft={draft} engine={engine} now={now} usual={usual} level={level} onLevel={setLevel} />
        </div>
      </Panel>
      <Panel title={t(S.words)} description={t(S.wordsText)}>
        <div className="stage-fields">
          <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(value) => change({ name: value })} error={isAsked && !name && t(K.missing)} />
          <LocalizedField label={t(K.description)} layout="stack" multiline rows={2} value={data.description} onChange={(description) => change({ description })} />
          <SelectField label={t(S.group)} value={data.group} onChange={(group) => change({ group })} options={GROUPS.map((group) => ({ value: group.id, label: t(group.name) }))} />
        </div>
      </Panel>
    </ItemPage>
  );
}
