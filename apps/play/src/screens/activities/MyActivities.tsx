import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { usedResourceIds, type Activity } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ENGINE_NAMES } from '@zero1/player';
import { useApp, useWorkshop } from '@zero1/runtime';
import { Button, EmptyState, SearchField, SelectField, Tabs, useToast } from '@zero1/ui';
import { useOpenFiles } from '../../app/importing.ts';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { useMusic } from '../../app/sound.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { matches, NO_FILTER, searchText } from '@zero1/studio/activity-filter.ts';
import { ActivityItem } from './ActivityItem.tsx';
import { LessonItem } from './LessonItem.tsx';
import { useNewLesson } from './NewLesson.tsx';
import { useNewStory } from './NewStory.tsx';
import { StoryItem } from './StoryItem.tsx';
import { REMOVED, S, SELECTED } from './strings.ts';
import { Versions } from './Versions.tsx';
import './activities.css';

const SHELVES = ['games', 'lessons', 'stories'] as const;
type Shelf = (typeof SHELVES)[number];

/** Everything a teacher has made or opened on this device. */
export function Screen() {
  const app = useApp();
  const { t, n } = useLocale();
  const go = useGo();
  const open = useOpenFiles();
  useMusic(null);
  const activities = useWorkshop((state) => state.activities);
  const lessons = useWorkshop((state) => state.lessons);
  const stories = useWorkshop((state) => state.stories);
  const [params, setParams] = useSearchParams();
  const shelf = SHELVES.find((id) => id === params.get('show')) ?? 'games';
  const lesson = useNewLesson();
  const story = useNewStory();

  const openFiles = async () => {
    const opened = await open(await app.platform.pickFiles({ extensions: ['zero1', 'zero1pack'], multiple: true }));
    const last = opened.at(-1);
    if (last?.kind === 'pack') void go(paths.pack(last.pack.id));
    else if (last?.kind === 'activities') setParams({ show: last.story ? 'stories' : last.lesson ? 'lessons' : 'games' }, { replace: true });
  };
  const openButton = (
    <Button icon="folder" size="lg" onClick={() => void openFiles()}>
      {t(S.open)}
    </Button>
  );
  const newGame = (
    <Button icon="create" size="lg" variant="primary" onClick={(event) => void go(paths.create, { origin: event })}>
      {t(S.newGame)}
    </Button>
  );
  const newLesson = (
    <Button icon="lesson" size="lg" variant="primary" onClick={(event) => lesson.begin(event.currentTarget)}>
      {t(S.newLesson)}
    </Button>
  );
  const newStory = (
    <Button icon="character" size="lg" variant="primary" onClick={(event) => story.begin(event.currentTarget)}>
      {t(S.newStory)}
    </Button>
  );

  return (
    <ToolPage
      title={t(S.title)}
      home
      onBack={(origin) => void go(paths.home, { origin, direction: 'out' })}
      actions={
        <>
          {openButton}
          {{ games: newGame, lessons: newLesson, stories: newStory }[shelf]}
        </>
      }
    >
      <div className="mine">
        <Tabs<Shelf>
          label={t(S.parts)}
          value={shelf}
          onChange={(show) => setParams({ show }, { replace: true })}
          tabs={[
            { id: 'games', label: t(S.games), icon: 'activities', badge: n(activities.length) },
            { id: 'lessons', label: t(S.lessons), icon: 'lesson', badge: n(lessons.length) },
            { id: 'stories', label: t(S.stories), icon: 'character', badge: n(stories.length) },
          ]}
        >
          {shelf === 'games' ? (
            activities.length > 0 ? (
              <Games activities={activities} />
            ) : (
              <EmptyState
                illustration={<Mascot who="one" expression="explaining" />}
                title={t(S.empty)}
                text={t(S.emptyText)}
                action={
                  <div className="mine-row">
                    {newGame}
                    {openButton}
                  </div>
                }
              />
            )
          ) : shelf === 'lessons' ? (
            lessons.length > 0 ? (
              <ul className="mine-list">
                {lessons.map((lesson) => (
                  <LessonItem key={lesson.id} lesson={lesson} />
                ))}
              </ul>
            ) : (
              <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(S.emptyLessons)} text={t(S.emptyLessonsText)} action={newLesson} />
            )
          ) : stories.length > 0 ? (
            <ul className="mine-grid">
              {stories.map((story) => (
                <StoryItem key={story.id} story={story} />
              ))}
            </ul>
          ) : (
            <EmptyState illustration={<Mascot who="zero" expression="explaining" />} title={t(S.emptyStories)} text={t(S.emptyStoriesText)} action={newStory} />
          )}
        </Tabs>
      </div>
      {lesson.dialog}
      {story.dialog}
    </ToolPage>
  );
}

function Games({ activities }: { activities: Activity[] }) {
  const app = useApp();
  const library = useLibraryContent();
  const { t, tn, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const saving = useSaving();
  const [filter, setFilter] = useState(NO_FILTER);
  const [order, setOrder] = useState<'date' | 'name'>('date');
  const [selected, setSelected] = useState<ReadonlySet<string> | null>(null);
  const [versionsOf, setVersionsOf] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);
  const wanted = useDeferredValue(filter);

  const all = useMemo(
    () => activities.map((activity) => ({ activity, text: searchText(activity, library, usedResourceIds(activity, app.engines)) })),
    [app, library, activities],
  );
  const shown = useMemo(() => {
    const found = all.filter(({ activity, text }) => matches(activity, text, wanted)).map(({ activity }) => activity);
    return order === 'date' ? found : found.sort((a, b) => t(a.title).localeCompare(t(b.title), lang));
  }, [all, wanted, order, t, lang]);
  const chosen = activities.filter((activity) => selected?.has(activity.id));

  const remove = async (doomed: Activity[]) => {
    try {
      const putBack = await app.workshop.remove(doomed.map(({ id }) => id));
      const title = doomed.length === 1 ? t(S.deleted, { name: t(doomed[0].title) || t(S.noTitle) }) : tn(REMOVED, doomed.length);
      toast.success(title, { action: { label: t(S.undo), onAction: () => void putBack() }, duration: 10_000 });
      setSelected((before) => before && new Set([...before].filter((id) => !doomed.some((activity) => activity.id === id))));
    } catch (error) {
      console.error('The activities could not be deleted.', error);
      toast.error(t(S.failed));
    }
  };
  const makeLesson = async () => {
    setBusy(true);
    try {
      const lesson = await app.workshop.saveLesson({ title: { [lang]: t(S.ourLesson) }, steps: chosen.map(({ id }) => ({ activityId: id })) });
      void go(paths.lessonEditor(lesson.id));
    } catch (error) {
      console.error('The lesson could not be saved.', error);
      toast.error(t(S.failed));
      setBusy(false);
    }
  };
  const saveSelected = async () => {
    setBusy(true);
    await saving.activities(chosen);
    setBusy(false);
  };

  return (
    <>
      <div className="mine-tools">
        <SearchField className="mine-search" label={t(S.search)} placeholder={t(S.search)} value={filter.words} onChange={(words) => setFilter((old) => ({ ...old, words }))} />
        <SelectField
          hideLabel
          label={t(S.kind)}
          value={filter.engineId}
          onChange={(engineId) => setFilter((old) => ({ ...old, engineId }))}
          options={[{ value: '', label: t(S.allKinds) }, ...Object.entries(ENGINE_NAMES).map(([value, name]) => ({ value, label: t(name) }))]}
        />
        <SelectField
          hideLabel
          label={t(S.sort)}
          value={order}
          onChange={setOrder}
          options={[
            { value: 'date', label: t(S.byDate) },
            { value: 'name', label: t(S.byName) },
          ]}
        />
        <Button icon="check" aria-pressed={selected !== null} onClick={() => setSelected(selected ? null : new Set())}>
          {t(selected ? S.stopSelecting : S.select)}
        </Button>
      </div>
      {shown.length === 0 ? (
        <EmptyState
          illustration={<Mascot who="one" expression="thinking" />}
          title={t(S.noneFound)}
          text={t(S.noneFoundText)}
          action={<Button onClick={() => setFilter(NO_FILTER)}>{t(S.showAll)}</Button>}
        />
      ) : (
        <ul className="mine-grid">
          {shown.map((activity) => (
            <ActivityItem
              key={activity.id}
              activity={activity}
              selected={selected ? selected.has(activity.id) : null}
              onSelect={(on) =>
                setSelected((before) => {
                  const next = new Set(before);
                  if (on) next.add(activity.id);
                  else next.delete(activity.id);
                  return next;
                })
              }
              onVersions={() => setVersionsOf(activity)}
              onRemove={() => void remove([activity])}
            />
          ))}
        </ul>
      )}
      {selected && (
        <div className="mine-bar" role="toolbar" aria-label={t(S.select)}>
          <strong role="status">{tn(SELECTED, chosen.length)}</strong>
          <Button variant="quiet" onClick={() => setSelected(new Set(shown.map(({ id }) => id)))}>
            {t(S.selectAll)}
          </Button>
          <span className="mine-row ms-auto">
            <Button icon="lesson" disabled={chosen.length === 0 || busy} onClick={() => void makeLesson()}>
              {t(S.makeLesson)}
            </Button>
            <Button icon="export" disabled={chosen.length === 0 || busy} onClick={() => void saveSelected()}>
              {t(S.saveSelected)}
            </Button>
            <Button icon="trash" variant="danger" disabled={chosen.length === 0 || busy} onClick={() => void remove(chosen)}>
              {t(S.delete)}
            </Button>
          </span>
        </div>
      )}
      <Versions activity={versionsOf} onClose={() => setVersionsOf(null)} />
    </>
  );
}
