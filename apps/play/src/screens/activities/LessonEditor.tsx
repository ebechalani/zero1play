import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Mascot } from '@zero1/art';
import type { Activity, Sequence } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { useApp, useChangedElsewhere, useWorkshop } from '@zero1/runtime';
import { ActivityPicker, moved, SortableList, useAutosave, type SaveState } from '@zero1/studio';
import { Badge, Button, ColorSwatches, EmptyState, IconButton, LocalizedField, Panel, TextArea, Toggle, type Tone } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { useGameGroups } from './games.ts';
import { GAMES, S } from './strings.ts';
import './activities.css';

const SHELF = paths.shelf('lessons');
const SAVE_BADGES: Record<SaveState, { tone: Tone; label: (typeof S)[keyof typeof S] }> = {
  saved: { tone: 'leaf', label: S.saved },
  waiting: { tone: 'neutral', label: S.saving },
  saving: { tone: 'neutral', label: S.saving },
  failed: { tone: 'coral', label: S.notSaved },
};

/** A lesson: games in an order, with notes for the teacher. Saves by itself. */
export function Screen() {
  const { lessonId = '' } = useParams();
  const [params] = useSearchParams();
  const { t } = useLocale();
  const go = useGo();
  const goBack = useGoBack(SHELF);
  const saved = useWorkshop((state) => state.lessons.find((lesson) => lesson.id === lessonId));
  const changed = useChangedElsewhere(lessonId);
  useMusic(null);
  if (!saved && !params.has('new')) {
    return (
      <ToolPage title={t(S.lessons)} onBack={(origin) => void goBack(origin)}>
        <EmptyState
          illustration={<Mascot who="zero" expression="thinking" />}
          title={t(S.lessonGone)}
          action={<Button onClick={(event) => void go(SHELF, { origin: event, direction: 'out' })}>{t(S.title)}</Button>}
        />
      </ToolPage>
    );
  }
  return <Editor key={`${lessonId} ${changed}`} id={lessonId} lesson={saved} />;
}

type Draft = Pick<Sequence, 'title' | 'description' | 'steps' | 'color' | 'status'>;
const EMPTY: Draft = { title: {}, description: {}, steps: [], color: '#2563EB', status: 'published' };

/** `lesson` is there as soon as it was saved once, so looking around never leaves an empty one behind. */
function Editor({ id, lesson }: { id: string; lesson: Sequence | undefined }) {
  const app = useApp();
  const library = useLibraryContent();
  const { t, tn, n, lang } = useLocale();
  const go = useGo();
  const goBack = useGoBack(SHELF);
  const groups = useGameGroups();
  const own = useWorkshop((state) => state.activities);
  const [draft, setDraft] = useState<Draft>(() => {
    if (!lesson) return EMPTY;
    const { title, description, steps, color, status } = lesson;
    return { title, description, steps, color, status };
  });
  const [picking, setPicking] = useState(false);
  const { state, flush } = useAutosave(draft, (value) => app.workshop.saveLesson({ ...value, id }));
  const change = (part: Partial<Draft>) => setDraft((before) => ({ ...before, ...part }));
  const { steps } = draft;

  const isOwn = (activityId: string) => own.some((activity) => activity.id === activityId);
  const activityOf = (activityId: string): Activity | undefined => own.find((activity) => activity.id === activityId) ?? library.activity(activityId);
  const nameOf = (activityId: string) => t(activityOf(activityId)?.title ?? S.missingStep) || t(S.noTitle);
  const changeStep = (index: number, note: string) =>
    change({
      steps: steps.map((step, i) => {
        if (i !== index) return step;
        const text = { ...step.note };
        if (note) text[lang] = note;
        else delete text[lang];
        return { ...step, note: text };
      }),
    });
  const start = async (to: string, origin: Element) => {
    if (await flush()) await go(to, { origin });
  };
  const here = paths.lessonEditor(id);
  const playable = steps.some((step) => activityOf(step.activityId));
  const badge = SAVE_BADGES[state];

  return (
    <ToolPage
      title={t(draft.title) || t(S.newLesson)}
      onBack={(origin) => void goBack(origin)}
      actions={
        <>
          {(lesson || draft !== EMPTY) && (
            <Badge tone={badge.tone} dot>
              {t(badge.label)}
            </Badge>
          )}
          <Button icon="present" size="lg" disabled={!playable} onClick={(event) => void start(paths.presentLesson(id, here), event.currentTarget)}>
            {t(S.present)}
          </Button>
          <Button icon="play" size="lg" variant="primary" disabled={!playable} onClick={(event) => void start(paths.lesson(id, here), event.currentTarget)}>
            {t(S.play)}
          </Button>
        </>
      }
    >
      <div className="lesson-editor">
        <Panel
          title={t(S.steps)}
          description={steps.length > 0 ? `${tn(GAMES, steps.length)}. ${t(S.noteHelp)}` : undefined}
          actions={
            <Button icon="plus" variant={steps.length === 0 ? 'primary' : 'secondary'} onClick={() => setPicking(true)}>
              {t(S.addSteps)}
            </Button>
          }
        >
          {steps.length === 0 ? (
            <EmptyState illustration={<Mascot who="one" expression="explaining" />} title={t(S.noSteps)} text={t(S.noStepsText)} />
          ) : (
            <SortableList
              className="lesson-steps"
              items={steps}
              keyOf={(step, index) => `${step.activityId}:${steps.slice(0, index).filter((other) => other.activityId === step.activityId).length}`}
              nameOf={(step) => nameOf(step.activityId)}
              onMove={(from, to) => change({ steps: moved(steps, from, to) })}
            >
              {(step, index, handle) => {
                const activity = activityOf(step.activityId);
                return (
                  <article className="lesson-step" data-missing={!activity || undefined}>
                    {handle}
                    <span className="lesson-step-number">{n(index + 1)}</span>
                    {activity ? <ActivityCover activity={activity} className="lesson-step-cover" /> : <span className="lesson-step-cover" />}
                    <div>
                      <h3>
                        {nameOf(step.activityId)}
                        {activity?.status === 'draft' && <Badge tone="yellow">{t(S.draft)}</Badge>}
                      </h3>
                      <TextArea hideLabel rows={1} label={t(S.stepNote)} placeholder={t(S.stepNote)} value={step.note?.[lang] ?? ''} maxLength={300} onChange={(note) => changeStep(index, note)} />
                    </div>
                    {isOwn(step.activityId) && <IconButton icon="edit" label={`${t(S.edit)}: ${nameOf(step.activityId)}`} onClick={(event) => void start(paths.studio(step.activityId, here), event.currentTarget)} />}
                    <IconButton icon="trash" label={t(S.removeStep, { name: nameOf(step.activityId) })} onClick={() => change({ steps: steps.filter((_, i) => i !== index) })} />
                  </article>
                );
              }}
            </SortableList>
          )}
        </Panel>
        <Panel className="lesson-about">
          <div className="grid gap-5">
            <LocalizedField label={t(S.lessonTitle)} value={draft.title} onChange={(title) => change({ title })} maxLength={80} placeholder={S.lessonHint} />
            <LocalizedField label={t(S.description)} optional multiline rows={3} value={draft.description} onChange={(description) => change({ description })} maxLength={400} />
            <ColorSwatches label={t(S.color)} value={draft.color} onChange={(color) => change({ color })} />
            <Toggle
              label={t(S.forChildren)}
              help={t(S.forChildrenHelp)}
              checked={draft.status === 'published'}
              onChange={(on) => change({ status: on ? 'published' : 'hidden' })}
            />
          </div>
        </Panel>
      </div>
      <ActivityPicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(ids) => {
          change({ steps: [...steps, ...ids.map((activityId) => ({ activityId }))] });
          setPicking(false);
        }}
        groups={groups}
      />
    </ToolPage>
  );
}
