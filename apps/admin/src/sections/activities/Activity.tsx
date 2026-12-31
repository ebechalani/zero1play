import { useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { createActivity, duplicateActivity, nowIso, slotToFill, type Activity } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityEditor, ResourcePicker, type EditorPanel } from '@zero1/studio';
import { useWorkspace } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { Chooser } from './Chooser.tsx';
import { Magic } from './Magic.tsx';
import { nextOrder } from './path.ts';
import { PlacePanel } from './PlacePanel.tsx';
import { S } from './strings.ts';
import { StudioBar, StudioFrame, useAddDraft } from './Studio.tsx';
import './studio.css';

export function Screen() {
  const { templateId } = useParams();
  const { id, isNew } = useItemId('act');
  if (isNew && !templateId) return <Chooser />;
  if (templateId === 'magic') return <Magic />;
  return <ActivityPage key={id} id={id} templateId={isNew ? templateId : undefined} />;
}

const BACK = '/activities';

/**
 * Something new begins with its pictures, like the studio of the teachers. They stay in the address.
 * It is the same page before and after the first save, so the editor keeps its open panel and its steps back.
 */
function ActivityPage({ id, templateId }: { id: string; templateId: string | undefined }) {
  const library = useLibrary();
  const { engines } = useWorkspace();
  const { lang } = useLocale();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const template = library.catalog.templates.find((one) => one.id === templateId);
  const engine = template && engines[template.engineId];
  const slot = engine && slotToFill({ engine, template, catalog: library.catalog });
  const chosen = params.get('with');
  if (templateId && !engine) return <NotFound back={BACK} />;
  if (slot && chosen === null) {
    const begin = (ids: string[]) => setParams((before) => ({ ...Object.fromEntries(before), with: ids.join() }), { replace: true });
    return <ResourcePicker open title={slot.label} kinds={slot.kinds} min={slot.min} max={slot.max} onPick={begin} onClose={() => void navigate('/activities/new', { replace: true })} />;
  }
  const create = (): Activity => {
    const resources = (chosen?.split(',') ?? []).flatMap((picture) => library.resource(picture) ?? []);
    const made = createActivity({ engine: engine!, template: template!, resources, catalog: library.catalog, lang, now: nowIso(), id });
    const worldId = params.get('world');
    return { ...made, origin: 'zero1', worldId, order: nextOrder(library.activities(), worldId) };
  };
  return <Desk id={id} create={template && create} />;
}

function Desk({ id, create }: { id: string; create: (() => Activity) | undefined }) {
  const draft = useDraft('activity', id, create);
  return draft ? <Studio draft={draft} /> : <NotFound back={BACK} />;
}

const keepInDraft = async () => {};
const copy = (activity: Activity): Activity => ({ ...duplicateActivity(activity), origin: 'zero1' });

function Studio({ draft }: { draft: Draft<'activity'> }) {
  const { t } = useLocale();
  const addDraft = useAddDraft();
  // Whether another game can open at once depends on what is unsaved at that moment.
  const isDirty = useRef(draft.isDirty);
  useEffect(() => void (isDirty.current = draft.isDirty));
  const panel = t(S.place);
  const editor = useCallback(
    (activity: Activity, round: number, leave: () => void) => {
      const panels: EditorPanel[] = [{ id: 'place', label: panel, icon: 'worlds', render: (now, change) => <PlacePanel activity={now} change={change} /> }];
      return (
        <ActivityEditor
          key={round}
          activity={activity}
          onSave={keepInDraft}
          onBack={leave}
          onAnother={(another) => void addDraft('activity', { ...another, origin: 'zero1' }, !isDirty.current)}
          actions={(state) => <StudioBar content={state.activity} isComplete={state.ready} />}
          panels={panels}
        />
      );
    },
    [addDraft, panel],
  );
  return (
    <StudioFrame draft={draft} back={BACK} copy={copy}>
      {editor}
    </StudioFrame>
  );
}
