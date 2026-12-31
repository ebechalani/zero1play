import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { createActivity, newId, nowIso, slotToFill, type Activity, type Template } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp, useChangedElsewhere, usePlayLang } from '@zero1/runtime';
import { ActivityEditor, ResourcePicker, useStudio, type EditorState } from '@zero1/studio';
import { Button, EmptyState, useToast } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { GameFinished } from './GameFinished.tsx';
import { S } from './strings.ts';
import './create.css';

/** The studio, for an activity of this device or for a new one that begins with a template. */
export function Screen() {
  const { templateId, activityId = '' } = useParams();
  const changed = useChangedElsewhere(activityId);
  useMusic(null);
  return templateId ? <Begin key={templateId} templateId={templateId} /> : <Open key={`${activityId} ${changed}`} activityId={activityId} />;
}

/** Keeps a new activity and opens it. */
function useNew() {
  const app = useApp();
  const { t } = useLocale();
  const go = useGo();
  const toast = useToast();
  return async (activity: Activity, replace: boolean) => {
    try {
      const saved = await app.workshop.save(activity);
      await go(paths.studio(saved.id), { replace });
    } catch (error) {
      console.error('The new activity could not be saved.', error);
      toast.error(t(S.failed));
    }
  };
}

/** A new game: first its pictures, then the studio. */
function Begin({ templateId }: { templateId: string }) {
  const library = useLibraryContent();
  const { engines, notes } = useStudio();
  const goBack = useGoBack(paths.create);
  const open = useNew();
  const { t } = useLocale();
  const lang = usePlayLang();
  const template = library.catalog.templates.find(({ id }) => id === templateId);
  const engine = template && engines[template.engineId];
  const slot = engine && slotToFill({ engine, template, catalog: library.catalog });
  const begun = useRef(false);

  const begin = (from: Template, ids: string[]) => {
    if (begun.current) return;
    begun.current = true;
    const resources = ids.flatMap((id) => library.resource(id) ?? []);
    void notes.touch(ids).catch(() => {});
    void open(createActivity({ engine: engines[from.engineId], template: from, resources, catalog: library.catalog, lang, now: nowIso(), id: newId('act') }), true);
  };
  // Some games can begin at once, such as the robot with its own rocks and flag.
  const atOnce = template && engine && !slot;
  useEffect(() => {
    if (atOnce) begin(template, []);
  });
  if (!template || !engine) {
    return (
      <ToolPage title={t(S.title)} onBack={(origin) => void goBack(origin)}>
        <EmptyState illustration={<Mascot who="one" expression="thinking" />} title={t(S.noTemplate)} />
      </ToolPage>
    );
  }
  return (
    <ToolPage title={t(template.name)} onBack={(origin) => void goBack(origin)}>
      {slot && <ResourcePicker open title={slot.label} kinds={slot.kinds} min={slot.min} max={slot.max} onPick={(ids) => begin(template, ids)} onClose={() => void goBack()} />}
    </ToolPage>
  );
}

function Open({ activityId }: { activityId: string }) {
  const app = useApp();
  const { t } = useLocale();
  const go = useGo();
  const goBack = useGoBack(paths.activities);
  const open = useNew();
  // Only the state at the beginning. From then on the editor knows better.
  const [activity] = useState(() => app.workshop.activity(activityId));
  const [finished, setFinished] = useState(false);
  // What somebody finds here stays as a version, however soon they come back to change it.
  const isKept = useRef(false);
  const save = async (next: Activity) => {
    await app.workshop.save(next, { always: !isKept.current });
    isKept.current = true;
  };

  if (!activity) {
    return (
      <ToolPage title={t(S.title)} onBack={(origin) => void goBack(origin)}>
        <EmptyState
          illustration={<Mascot who="zero" expression="thinking" />}
          title={t(S.gone)}
          text={t(S.goneText)}
          action={<Button onClick={(event) => void go(paths.activities, { origin: event, direction: 'out' })}>{t(S.mine)}</Button>}
        />
      </ToolPage>
    );
  }
  const actions = (state: EditorState) => (
    <>
      <Button
        variant="primary"
        icon="check"
        disabled={!state.ready}
        onClick={() => {
          // The teacher has looked at it. A game that was hidden on purpose stays hidden.
          if (state.activity.status === 'draft') state.setStatus('published');
          setFinished(true);
          // The question covers the button that ends a recording.
          void state.flush();
        }}
      >
        {t(S.finish)}
      </Button>
      <GameFinished open={finished} state={state} onClose={() => setFinished(false)} />
    </>
  );
  return (
    <main className="create-studio">
      <ActivityEditor activity={activity} onSave={save} onBack={(origin) => void goBack(origin)} onAnother={(another) => void open(another, false)} actions={actions} />
    </main>
  );
}
