import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate, useNavigationType, useSearchParams } from 'react-router';
import { Icon, Mascot, type IconName } from '@zero1/art';
import { bestStars, CORE_PACK_ID, duplicateStory, isPrintable, LANG_INFO, storyLangs, storyResourceIds, usedResourceIds, type Activity, type Lang, type Mission } from '@zero1/core';
import { useLocale, YEARS, YEARS_FROM } from '@zero1/i18n';
import { ActivityCover, LessonCover, NewSign, StoryCover } from '@zero1/player';
import { useApp, useContent, usePlayLang, useProgress } from '@zero1/runtime';
import { Badge, Button, cx, EmptyState, IconButton, Menu, RoundButton, SearchField, SelectField, Stars, useToast } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { copyOfLesson, useLibraryContent, useReadyLessons, type ReadyLesson } from '../../parts/activities.ts';
import { usePlayer } from '../../parts/players.ts';
import { PlayerBadge, ScreenHead } from '../../parts/ScreenHead.tsx';
import { inBrowsingOrder, LESSON_KIND, matches, NO_FILTER, searchText, STORY_KIND } from '@zero1/studio/activity-filter.ts';
import { useKindsIn } from '@zero1/studio/kinds/useKindsIn.ts';
import { arrange } from '../packs/shelf.ts';
import { EVERYTHING, placeFrom, placeOf, type Place } from './place.ts';
import { GAMES, K, LESSONS, S, STORIES } from './strings.ts';
import { WorldRow } from './WorldRow.tsx';
import './browse.css';

const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/** So many games are on the screen at once. The others follow a moment later, which an old computer needs. */
const FIRST = 20;
/** What only grown-ups look for. Children choose a world or a pack by its picture. */
const NO_SEARCH = { words: NO_FILTER.words, engineId: NO_FILTER.engineId, age: NO_FILTER.age, tools: false };

/** All stories, lessons and games in one list, for everybody who would rather choose than explore. */
export function Screen() {
  const [params] = useSearchParams();
  const address = placeOf(placeFrom(params), params.get('at') ?? '');
  // The news about new games can lead here while this list is open already. Then it begins anew. It does not
  // when it only notes its own place, before a game is opened.
  const isNote = useNavigationType() === 'REPLACE';
  const [arrival, setArrival] = useState(address);
  if (arrival !== address && !isNote) setArrival(address);
  return <AllGames key={arrival} />;
}

function AllGames() {
  const app = useApp();
  const library = useLibraryContent();
  usePlayer();
  const lang = usePlayLang();
  const { t, tn } = useLocale();
  const goBack = useGoBack(paths.worlds);
  const attempts = useProgress((state) => state.attempts);
  const best = useMemo(() => bestStars(attempts), [attempts]);
  const [params] = useSearchParams();
  const [place, setPlace] = useState<Place>(() => placeFrom(params));
  const wanted = useDeferredValue(place);
  const change = (part: Partial<Place>) => setPlace((old) => ({ ...old, ...part }));
  const isSearching = place.tools;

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
  const worlds = library.catalog.worlds.filter((world) => world.enabled && all.some(({ activity }) => activity.worldId === world.id)).sort((a, b) => a.order - b.order);
  const kinds = useKindsIn(useMemo(() => all.map(({ activity }) => activity), [all]));
  const { installed } = useContent();
  const packs = useMemo(
    () => arrange({ installed, offer: null, job: null }, lang).ready.flatMap(({ installed: pack }) => (pack && pack.id !== CORE_PACK_ID && pack.manifest.activities.length > 0 ? pack : [])),
    [installed, lang],
  );
  // A world that was switched off and a pack that was removed can still be in the address.
  const world = worlds.find(({ id }) => id === place.worldId);
  const pack = packs.find(({ id }) => id === place.packId);
  // The newest games stay together when they are played. Only their signs go away.
  const newest = useMemo(() => all.flatMap(({ activity }) => (activity.isNew ? [activity] : [])), [all]);
  const isNew = place.isNew && newest.length > 0;
  const isHere = useMemo(() => {
    const filter = worlds.some(({ id }) => id === wanted.worldId) ? wanted : { ...wanted, worldId: '' };
    const chosen = packs.find(({ id }) => id === wanted.packId)?.manifest;
    const inPack = chosen && new Set([...chosen.activities, ...chosen.sequences, ...chosen.missions].map(({ id }) => id));
    const fresh = wanted.isNew && newest.length > 0 && new Set(newest.map(({ id }) => id));
    return (item: Parameters<typeof matches>[0], text: string) => (!inPack || inPack.has(item.id)) && (!fresh || fresh.has(item.id)) && matches(item, text, filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the worlds come from the list of all games
  }, [all, newest, packs, wanted]);
  const shown = useMemo(() => all.filter(({ activity, text }) => isHere(activity, text)), [all, isHere]);
  const lessons = useMemo(() => allLessons.filter(({ lesson, text }) => isHere(lesson, text)), [allLessons, isHere]);
  const stories = useMemo(() => allStories.filter(({ story, text }) => isHere(story, text)), [allStories, isHere]);
  const others = stories.length + lessons.length;

  const list = useRef<HTMLDivElement>(null);
  const last = params.get('at');
  const isWhole = useDeferredValue(true, last !== null);
  useLayoutEffect(() => {
    if (!last) return;
    const card = list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(last)}"]`);
    card?.scrollIntoView({ block: 'center' });
    card?.querySelector('button')?.focus({ preventScroll: true });
    // Once, for whoever comes back from a game.
  }, []);
  const toggleSearch = () => {
    flushSync(() => change(isSearching ? NO_SEARCH : { tools: true }));
    if (!isSearching) list.current?.querySelector('input')?.focus();
  };
  const color = world?.palette.primary ?? pack?.summary.color;

  return (
    <main className="browse" data-world={color && ''} style={color ? ({ '--world': color } as CSSProperties) : undefined}>
      <ScreenHead onBack={(origin) => void goBack(origin)} title={t(K.allGames)}>
        <RoundButton icon="search" color="white" label={t(S.search)} pressed={isSearching} onClick={toggleSearch} />
        <PlayerBadge />
      </ScreenHead>
      <WorldRow
        worlds={worlds}
        packs={packs.map(({ summary }) => summary)}
        hasNew={newest.length > 0}
        value={{ worldId: world?.id ?? '', packId: pack?.id ?? '', isNew }}
        onChange={(where) => {
          change(where);
          list.current?.scrollTo({ top: 0 });
        }}
      />
      <div className="browse-list" ref={list}>
        {isSearching && (
          <div className="browse-filters">
            <SearchField size="lg" label={t(S.search)} value={place.words} onChange={(words) => change({ words })} className="browse-search" />
            <SelectField
              size="lg"
              hideLabel
              label={t(S.kind)}
              value={place.engineId}
              onChange={(engineId) => change({ engineId })}
              options={[
                { value: '', label: t(S.allKinds) },
                ...(allStories.length > 0 ? [{ value: STORY_KIND, label: t(S.stories) }] : []),
                ...(allLessons.length > 0 ? [{ value: LESSON_KIND, label: t(S.lessons) }] : []),
                ...kinds,
              ]}
            />
            <SelectField
              size="lg"
              hideLabel
              label={t(S.age)}
              value={String(place.age ?? '')}
              onChange={(age) => change({ age: age ? Number(age) : null })}
              options={[{ value: '', label: t(S.allAges) }, ...AGES.map((age) => ({ value: String(age), label: tn(YEARS, age) }))]}
            />
          </div>
        )}
        <p className={cx('browse-count', !isSearching && 'sr-only')} role="status">
          {[stories.length > 0 && tn(STORIES, stories.length), lessons.length > 0 && tn(LESSONS, lessons.length), (shown.length > 0 || others === 0) && tn(GAMES, shown.length)]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {shown.length + others === 0 ? (
          <EmptyState
            illustration={<Mascot who="one" expression="thinking" />}
            title={t(S.noneTitle)}
            text={t(S.noneText)}
            action={placeOf({ ...place, tools: false, from: '' }) !== placeOf(EVERYTHING) && <Button onClick={() => change({ ...EVERYTHING, from: place.from })}>{t(S.reset)}</Button>}
          />
        ) : (
          <ul>
            {stories.map(({ story }) => (
              <StoryCard key={story.id} story={story} here={placeOf(place, story.id)} tools={isSearching} />
            ))}
            {lessons.map((one) => (
              <LessonCard key={one.lesson.id} {...one} here={placeOf(place, one.lesson.id)} tools={isSearching} />
            ))}
            {(isWhole ? shown : shown.slice(0, FIRST)).map(({ activity }) => (
              <GameCard key={activity.id} activity={activity} stars={best.get(activity.id)} here={placeOf(place, activity.id)} tools={isSearching} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

interface Shown {
  /** The address of this card, to come back to. */
  here: string;
  /** Shows the menu for grown-ups. Children get nothing but the picture that starts the game. */
  tools: boolean;
}

interface CardProps extends Shown {
  item: Pick<Activity, 'id' | 'title' | 'ageRange'>;
  cover: ReactNode;
  /** Carries the sign "New". */
  isNew?: boolean;
  /** The address that plays it. */
  to: string;
  languages: readonly Lang[];
  /** What a child has reached. Without it the ages are shown. */
  reached?: ReactNode;
  /** Where else it can be opened. */
  entries?: { label: string; icon: IconName; to: string }[];
  /** Copies it for the teacher, and answers with the address where it can be changed. */
  onCopy(): Promise<string>;
}

function Card({ item, cover, isNew, here, tools, to, languages, reached, entries = [], onCopy }: CardProps) {
  const go = useGo();
  const navigate = useNavigate();
  const toast = useToast();
  const { t, tn, n } = useLocale();
  const lang = usePlayLang();
  const [from, until] = item.ageRange;
  const open = async (address: string, origin?: Element) => {
    // The button of the device for going back leads to this card, too.
    await navigate(here, { replace: true });
    void go(address, { origin });
  };
  const makeOwn = async () => {
    try {
      await open(await onCopy());
    } catch (error) {
      console.error('The copy could not be saved.', error);
      toast.error(t(S.notCopied));
    }
  };
  return (
    <li className="browse-card" data-id={item.id}>
      <button type="button" className="browse-open" onClick={(event) => void open(to, event.currentTarget)}>
        {cover}
        <span className="browse-title">{t(item.title)}</span>
        {isNew && <NewSign className="browse-sign" />}
      </button>
      <div className="browse-foot">
        <div className="browse-facts">
          {reached || <span>{tn(YEARS_FROM, until, { from: n(from) })}</span>}
          {!languages.includes(lang) && languages.map((other) => <Badge key={other}>{LANG_INFO[other].nativeName}</Badge>)}
        </div>
        {tools && (
          <Menu
            label={t(S.more, { title: t(item.title) })}
            align="end"
            trigger={<IconButton icon="more" label={t(S.more, { title: t(item.title) })} />}
            entries={[
              ...[{ label: t(S.play), icon: 'play' as const, to }, ...entries].map((entry) => ({ label: entry.label, icon: entry.icon, onSelect: () => void open(entry.to) })),
              'line',
              { label: t(S.ownVersion), icon: 'duplicate', onSelect: () => void makeOwn() },
            ]}
          />
        )}
      </div>
    </li>
  );
}

function GameCard({ activity, stars, here, tools }: { activity: Activity; stars: number | undefined } & Shown) {
  const app = useApp();
  const { t } = useLocale();
  return (
    <Card
      item={activity}
      cover={<ActivityCover activity={activity} className="browse-cover" />}
      isNew={activity.isNew && stars === undefined}
      here={here}
      tools={tools}
      to={paths.play(activity.id, here)}
      languages={activity.languages}
      reached={stars !== undefined && <Stars value={stars} size="sm" />}
      entries={[
        { label: t(S.present), icon: 'present', to: paths.present(activity.id, here) },
        ...(isPrintable(activity, app.engines) ? [{ label: t(S.print), icon: 'print' as const, to: paths.worksheet(activity.id, here) }] : []),
      ]}
      onCopy={async () => paths.studio((await app.workshop.duplicate(activity)).id)}
    />
  );
}

function StoryCard({ story, here, tools }: { story: Mission } & Shown) {
  const app = useApp();
  const isDone = useProgress((state) => state.missionsDone.includes(story.id));
  return (
    <Card
      item={story}
      cover={<StoryCover story={story} className="browse-cover" />}
      here={here}
      tools={tools}
      to={paths.story(story.id, here)}
      languages={storyLangs(story)}
      reached={isDone && <Icon name="star" />}
      onCopy={async () => paths.storyEditor((await app.workshop.saveStory(duplicateStory(story))).id)}
    />
  );
}

function LessonCard({ lesson, activities, languages, here, tools }: ReadyLesson & Shown) {
  const app = useApp();
  const { t, tn } = useLocale();
  return (
    <Card
      item={lesson}
      cover={<LessonCover lesson={lesson} activities={activities} className="browse-cover" />}
      here={here}
      tools={tools}
      to={paths.lesson(lesson.id, here)}
      languages={languages}
      reached={<span>{tn(GAMES, activities.length)}</span>}
      entries={[{ label: t(S.present), icon: 'present', to: paths.presentLesson(lesson.id, here) }]}
      onCopy={async () => paths.lessonEditor((await app.workshop.saveLesson(copyOfLesson(lesson))).id)}
    />
  );
}
