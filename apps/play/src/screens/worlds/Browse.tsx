import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { Icon, Mascot } from '@zero1/art';
import { bestStars, duplicateStory, LANG_INFO, storyLangs, storyResourceIds, usedResourceIds, type Activity, type Lang, type Mission } from '@zero1/core';
import { useLocale, YEARS, YEARS_FROM } from '@zero1/i18n';
import { ActivityCover, ENGINE_NAMES, LessonCover, StoryCover } from '@zero1/player';
import { useApp, usePlayLang, useProgress } from '@zero1/runtime';
import { Badge, Button, EmptyState, IconButton, Menu, SearchField, SelectField, Stars, useToast, type MenuEntry } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { copyOfLesson, useLibraryContent, useReadyLessons, type ReadyLesson } from '../../parts/activities.ts';
import { usePlayer } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { inBrowsingOrder, isFiltered, LESSON_KIND, matches, NO_FILTER, searchText, STORY_KIND, type Filter } from '@zero1/studio/activity-filter.ts';
import { GAMES, LESSONS, S, STORIES } from './strings.ts';
import './browse.css';

const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** All stories, lessons and games in one list, for everybody who would rather choose than explore. */
export function Screen() {
  const app = useApp();
  const library = useLibraryContent();
  usePlayer();
  const lang = usePlayLang();
  const { t, tn } = useLocale();
  const goBack = useGoBack(paths.worlds);
  const attempts = useProgress((state) => state.attempts);
  const best = useMemo(() => bestStars(attempts), [attempts]);
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const wanted = useDeferredValue(filter);
  const change = (part: Partial<Filter>) => setFilter((old) => ({ ...old, ...part }));

  const { revision } = library;
  const all = useMemo(
    () =>
      library
        .activities()
        .filter((activity) => activity.status === 'published')
        .sort(inBrowsingOrder(library, lang))
        .map((activity) => ({ activity, text: searchText(activity, library, usedResourceIds(activity, app.engines)) })),
    [app, library, revision, lang],
  );
  const allStories = useMemo(
    () =>
      library
        .missions()
        .filter((story) => story.status === 'published')
        .map((story) => ({ story, text: searchText(story, library, storyResourceIds(story)) })),
    [library, revision],
  );
  const ready = useReadyLessons();
  const allLessons = useMemo(
    () => ready.map((one) => ({ ...one, text: searchText(one.lesson, library, one.activities.flatMap((activity) => usedResourceIds(activity, app.engines))) })),
    [app, library, ready],
  );
  const shown = useMemo(() => all.filter(({ activity, text }) => matches(activity, text, wanted)), [all, wanted]);
  const lessons = useMemo(() => allLessons.filter(({ lesson, text }) => matches(lesson, text, wanted)), [allLessons, wanted]);
  const stories = useMemo(() => allStories.filter(({ story, text }) => matches(story, text, wanted)), [allStories, wanted]);
  const others = stories.length + lessons.length;
  const worlds = library.catalog.worlds.filter((world) => world.enabled && all.some(({ activity }) => activity.worldId === world.id));

  return (
    <main className="browse">
      <ScreenHead onBack={(origin) => void goBack(origin)} title={t(S.title)} />
      <div className="browse-filters">
        <SearchField size="lg" label={t(S.search)} value={filter.words} onChange={(words) => change({ words })} className="browse-search" />
        <SelectField
          size="lg"
          hideLabel
          label={t(S.world)}
          value={filter.worldId}
          onChange={(worldId) => change({ worldId })}
          options={[{ value: '', label: t(S.allWorlds) }, ...worlds.map((world) => ({ value: world.id, label: t(world.name) }))]}
        />
        <SelectField
          size="lg"
          hideLabel
          label={t(S.kind)}
          value={filter.engineId}
          onChange={(engineId) => change({ engineId })}
          options={[
            { value: '', label: t(S.allKinds) },
            ...(allStories.length > 0 ? [{ value: STORY_KIND, label: t(S.stories) }] : []),
            ...(allLessons.length > 0 ? [{ value: LESSON_KIND, label: t(S.lessons) }] : []),
            ...Object.entries(ENGINE_NAMES).map(([value, name]) => ({ value, label: t(name) })),
          ]}
        />
        <SelectField
          size="lg"
          hideLabel
          label={t(S.age)}
          value={String(filter.age ?? '')}
          onChange={(age) => change({ age: age ? Number(age) : null })}
          options={[{ value: '', label: t(S.allAges) }, ...AGES.map((age) => ({ value: String(age), label: tn(YEARS, age) }))]}
        />
      </div>
      <div className="browse-list">
        <p className="browse-count" role="status">
          {[stories.length > 0 && tn(STORIES, stories.length), lessons.length > 0 && tn(LESSONS, lessons.length), (shown.length > 0 || others === 0) && tn(GAMES, shown.length)]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {shown.length + others === 0 ? (
          <EmptyState
            illustration={<Mascot who="one" expression="thinking" />}
            title={t(S.noneTitle)}
            text={t(S.noneText)}
            action={isFiltered(filter) && <Button onClick={() => setFilter(NO_FILTER)}>{t(S.reset)}</Button>}
          />
        ) : (
          <ul>
            {stories.map(({ story }) => (
              <StoryCard key={story.id} story={story} />
            ))}
            {lessons.map((one) => (
              <LessonCard key={one.lesson.id} {...one} />
            ))}
            {shown.map(({ activity }) => (
              <GameCard key={activity.id} activity={activity} stars={best.get(activity.id)} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

interface CardProps {
  item: Pick<Activity, 'title' | 'ageRange'>;
  cover: ReactNode;
  /** The address that plays it. */
  to: string;
  languages: readonly Lang[];
  /** What a child has reached. Without it the ages are shown. */
  reached?: ReactNode;
  /** What else one can do with it, apart from a version of one's own. */
  entries?: MenuEntry[];
  /** Copies it for the teacher, and answers with the address where it can be changed. */
  onCopy(): Promise<string>;
}

function Card({ item, cover, to, languages, reached, entries = [], onCopy }: CardProps) {
  const go = useGo();
  const toast = useToast();
  const { t, tn, n } = useLocale();
  const lang = usePlayLang();
  const [from, until] = item.ageRange;
  const makeOwn = async () => {
    try {
      void go(await onCopy());
    } catch (error) {
      console.error('The copy could not be saved.', error);
      toast.error(t(S.notCopied));
    }
  };
  return (
    <li className="browse-card">
      <button type="button" className="browse-open" onClick={(event) => void go(to, { origin: event })}>
        {cover}
        <span className="browse-title">{t(item.title)}</span>
      </button>
      <div className="browse-facts">
        {reached || <span>{tn(YEARS_FROM, until, { from: n(from) })}</span>}
        {!languages.includes(lang) && languages.map((other) => <Badge key={other}>{LANG_INFO[other].nativeName}</Badge>)}
        <Menu
          label={t(S.more, { title: t(item.title) })}
          align="end"
          trigger={<IconButton icon="more" label={t(S.more, { title: t(item.title) })} className="ms-auto" />}
          entries={[
            { label: t(S.play), icon: 'play', onSelect: () => void go(to) },
            ...entries,
            'line',
            { label: t(S.ownVersion), icon: 'duplicate', onSelect: () => void makeOwn() },
          ]}
        />
      </div>
    </li>
  );
}

function GameCard({ activity, stars }: { activity: Activity; stars: number | undefined }) {
  const app = useApp();
  const go = useGo();
  const { t } = useLocale();
  return (
    <Card
      item={activity}
      cover={<ActivityCover activity={activity} className="browse-cover" />}
      to={paths.play(activity.id, paths.browse)}
      languages={activity.languages}
      reached={stars !== undefined && <Stars value={stars} size="sm" />}
      entries={[
        { label: t(S.present), icon: 'present', onSelect: () => void go(paths.present(activity.id, paths.browse)) },
        { label: t(S.print), icon: 'print', onSelect: () => void go(paths.worksheet(activity.id, paths.browse)) },
      ]}
      onCopy={async () => paths.studio((await app.workshop.duplicate(activity)).id)}
    />
  );
}

function StoryCard({ story }: { story: Mission }) {
  const app = useApp();
  const isDone = useProgress((state) => state.missionsDone.includes(story.id));
  return (
    <Card
      item={story}
      cover={<StoryCover story={story} className="browse-cover" />}
      to={paths.story(story.id, paths.browse)}
      languages={storyLangs(story)}
      reached={isDone && <Icon name="star" />}
      onCopy={async () => paths.storyEditor((await app.workshop.saveStory(duplicateStory(story))).id)}
    />
  );
}

function LessonCard({ lesson, activities, languages }: ReadyLesson) {
  const app = useApp();
  const go = useGo();
  const { t, tn } = useLocale();
  return (
    <Card
      item={lesson}
      cover={<LessonCover lesson={lesson} activities={activities} className="browse-cover" />}
      to={paths.lesson(lesson.id, paths.browse)}
      languages={languages}
      reached={<span>{tn(GAMES, activities.length)}</span>}
      entries={[{ label: t(S.present), icon: 'present', onSelect: () => void go(paths.presentLesson(lesson.id, paths.browse)) }]}
      onCopy={async () => paths.lessonEditor((await app.workshop.saveLesson(copyOfLesson(lesson))).id)}
    />
  );
}
