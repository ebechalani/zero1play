import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { bestStars, CORE_PACK_ID, storyResourceIds, usedResourceIds } from '@zero1/core';
import { useLocale, YEARS } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { useApp, useContent, usePlayLang, useProgress } from '@zero1/runtime';
import { Button, cx, EmptyState, RoundButton, SearchField, SelectField } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { asGame, asLesson, asStory, CLASSROOM, NEWEST, useLibraryContent, useMade, useReadyLessons, type Playable } from '../../parts/activities.ts';
import { groupOf, GROUPS, inKindOrder, oneOfEach } from '../../parts/groups.ts';
import { usePlayer } from '../../parts/players.ts';
import { PlayerBadge, ScreenHead } from '../../parts/ScreenHead.tsx';
import { inBrowsingOrder, LESSON_KIND, matches, NO_FILTER, searchText, STORY_KIND } from '@zero1/studio/activity-filter.ts';
import { useKindsIn } from '@zero1/studio/kinds/useKindsIn.ts';
import { arrange } from '../packs/shelf.ts';
import { GameCard, LessonCard, StoryCard } from './Cards.tsx';
import { Part, PartHead, PartSign, SHORT, type PartName } from './Part.tsx';
import { EVERYTHING, NOTE, placeFrom, placeOf, STORIES, wayOut, type Place } from './place.ts';
import { GAMES, K, LESSONS, S, STORIES as STORY_COUNT } from './strings.ts';
import { WorldRow } from './WorldRow.tsx';
import './browse.css';

const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/** So many games are on the screen at once. The others follow a moment later, which an old computer needs. */
const FIRST = 20;
/** From so many games on they stand in rows, kind by kind. Fewer are easily seen all together. */
const MANY = 40;
const NOWHERE = { worldId: '', packId: '', isNew: false, group: '' };
/** What only grown-ups look for. Children choose a world or a pack by its picture. */
const NO_SEARCH = { words: NO_FILTER.words, engineId: NO_FILTER.engineId, age: NO_FILTER.age, tools: false };

type Entry = Playable & {
  /** Everything that could be typed to find it. */
  text: string;
  /** Somebody has made it on this device. */
  isOwn: boolean;
  isNew: boolean;
};
const itemOf = (what: Playable) => (what.kind === 'game' ? what.activity : what.kind === 'lesson' ? what.lesson : what.story);
const count = (entries: readonly Entry[], kind: Entry['kind']) => entries.filter((entry) => entry.kind === kind).length;

/** All stories, lessons and games in one list, for everybody who would rather choose than explore. */
export function Screen() {
  const [params] = useSearchParams();
  const address = placeOf(placeFrom(params), params.get('at') ?? '', params.get('part') ?? '');
  // A part of the list, and the news about new games, can lead here while it is open already. Then it begins
  // anew. It does not when it only notes its own place, before a game is opened.
  const { state } = useLocation();
  const isNote = useNavigationType() === 'REPLACE' && state?.isNote === true;
  const [visit, setVisit] = useState({ address, count: 0 });
  if (visit.address !== address) setVisit({ address, count: visit.count + (isNote ? 0 : 1) });
  return <AllGames key={visit.count} />;
}

/** Everything there is: first what was made for this class, then the stories, the lessons and the games of the library. */
function useEntries(): Entry[] {
  const app = useApp();
  const library = useLibraryContent();
  const lang = usePlayLang();
  const made = useMade();
  const ready = useReadyLessons();
  const { revision } = library;
  return useMemo(() => {
    const entry = (what: Playable, isOwn = false, isNew = false): Entry => {
      const games = what.kind === 'game' ? [what.activity] : what.kind === 'lesson' ? what.activities : [];
      const pictures = what.kind === 'story' ? storyResourceIds(what.story) : games.flatMap((activity) => usedResourceIds(activity, app.engines));
      // Such a game names no island of its own. Whoever types "my classroom" still means these.
      const item = isOwn ? { ...itemOf(what), worldId: CLASSROOM } : itemOf(what);
      return { ...what, isOwn, isNew, text: searchText(item, library, pictures) };
    };
    const isOut = ({ status }: { status: string }) => status === 'published';
    return [
      ...made.map((one) => entry(one, true, one.isNew)),
      ...library.missions().filter(isOut).map((story) => entry(asStory(story))),
      ...ready.map(({ lesson, activities }) => entry(asLesson(lesson, activities))),
      ...library.activities().filter(isOut).sort(inBrowsingOrder(library, lang)).map((activity) => entry(asGame(activity), false, activity.isNew)),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  }, [app, library, revision, lang, made, ready]);
}

function AllGames() {
  const library = useLibraryContent();
  usePlayer();
  const lang = usePlayLang();
  const { t, tn } = useLocale();
  const go = useGo();
  const navigate = useNavigate();
  const attempts = useProgress((state) => state.attempts);
  const best = useMemo(() => bestStars(attempts), [attempts]);
  const [params] = useSearchParams();
  const [place, setPlace] = useState<Place>(() => placeFrom(params));
  const goBack = useGoBack(paths.worlds, place.from);
  const wanted = useDeferredValue(place);
  const change = (part: Partial<Place>) => setPlace((old) => ({ ...old, ...part }));
  const isSearching = place.tools;

  const all = useEntries();
  const games = useMemo(() => all.flatMap((entry) => (entry.kind === 'game' ? entry.activity : [])), [all]);
  const kinds = useKindsIn(games);
  const { catalog } = library;
  const worlds = useMemo(() => {
    const used = new Set(all.map((entry) => (entry.isOwn ? CLASSROOM : entry.kind === 'game' ? entry.activity.worldId : null)));
    // What was made for this class is what its children look for first.
    return catalog.worlds.filter(({ id, enabled }) => enabled && used.has(id)).sort((a, b) => Number(b.id === CLASSROOM) - Number(a.id === CLASSROOM) || a.order - b.order);
  }, [all, catalog]);
  const { installed } = useContent();
  const packs = useMemo(
    () => arrange({ installed, offer: null, job: null }, lang).ready.flatMap(({ installed: pack }) => (pack && pack.id !== CORE_PACK_ID && pack.manifest.activities.length > 0 ? pack : [])),
    [installed, lang],
  );

  /** Every part of the list that has a name of its own, and what belongs to it. */
  const parts = useMemo(() => {
    const groups = new Map(all.map((entry) => [entry, entry.kind === 'game' && !entry.isOwn ? groupOf(entry.activity, catalog) : null]));
    const list: (PartName & { id: string; where: Partial<Place>; has(entry: Entry): boolean })[] = [
      ...worlds.filter(({ id }) => id === CLASSROOM).map((world) => ({ id: CLASSROOM, name: world.name, sign: <WorldPicture world={world} still />, where: { worldId: CLASSROOM }, has: ({ isOwn }: Entry) => isOwn })),
      // The newest games stay together when they are played. Only their signs go away.
      { id: NEWEST, name: K.newGames, sign: <PartSign icon="sparkles" color="pink" />, where: { isNew: true }, has: ({ isOwn, isNew }) => isNew && !isOwn },
      { id: STORIES, name: K.storiesAndLessons, sign: <PartSign icon="character" color="purple" />, where: { group: STORIES }, has: ({ isOwn, kind }) => kind !== 'game' && !isOwn },
      ...GROUPS.map(({ id, name, icon, color }) => ({ id, name, sign: <PartSign icon={icon} color={color} />, where: { group: id }, has: (entry: Entry) => groups.get(entry) === id })),
    ];
    const inOrder = inKindOrder(library, lang);
    return list
      .map((part) => ({ ...part, entries: all.filter(part.has).sort((a, b) => (a.kind === 'game' && b.kind === 'game' && !a.isOwn ? inOrder(a.activity, b.activity) : 0)) }))
      .filter(({ entries }) => entries.length > 0);
  }, [all, worlds, catalog, library, lang]);

  /** The chosen place. A world that was switched off and a pack that was removed can still be in the address. */
  const whereIs = ({ worldId, packId, isNew, group }: Place) => {
    const pack = packs.find(({ id }) => id === packId);
    const part = parts.find(({ id }) => (isNew ? id === NEWEST : id === group || (id === CLASSROOM && worldId === CLASSROOM)));
    const world = worlds.find(({ id }) => id === worldId);
    return pack ? { pack } : part ? { part, world } : { world };
  };
  const here: ReturnType<typeof whereIs> = whereIs(place);
  const shown = useMemo(() => {
    const { pack, part, world }: ReturnType<typeof whereIs> = whereIs(wanted);
    const inPack = pack && new Set([...pack.manifest.activities, ...pack.manifest.sequences, ...pack.manifest.missions].map(({ id }) => id));
    const entries = part ? part.entries : pack || world ? all.filter(({ isOwn }) => !isOwn) : all;
    const filter = { ...wanted, worldId: (!part && world?.id) || '' };
    return entries.filter((entry) => (!inPack || inPack.has(entry.id)) && matches(itemOf(entry), entry.text, filter));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the chosen place comes from these lists
  }, [all, packs, parts, worlds, wanted]);
  const isOverview = games.length >= MANY && placeOf({ ...wanted, tools: false, from: '' }) === placeOf(EVERYTHING);

  const list = useRef<HTMLDivElement>(null);
  const last = params.get('at');
  const isWhole = useDeferredValue(true, last !== null || params.has('part'));
  useLayoutEffect(() => {
    const row = list.current!.querySelector(`[data-part="${CSS.escape(params.get('part') ?? '')}"]`);
    const card = last && (row ?? list.current!).querySelector(`[data-id="${CSS.escape(last)}"]`);
    // A short row does not show all of its cards. Then its name is near enough.
    const target = card && (card.checkVisibility?.() ?? true) ? card : row;
    target?.scrollIntoView({ block: target === row ? 'start' : 'center' });
    target?.querySelector('button')?.focus({ preventScroll: true });
    // Once, for whoever comes back from a game or from a whole part.
  }, []);
  const choose = (where: Partial<Place>) => {
    change({ ...NOWHERE, ...where, from: wayOut(place) });
    list.current?.scrollTo({ top: 0 });
  };
  /** Shows a whole part. The way back leads to its row, with the button of the device, too. */
  const open = async (part: string, where: Partial<Place>, origin: Element) => {
    const row = placeOf(place, '', part);
    await navigate(row, { replace: true, state: NOTE });
    void go(placeOf({ ...place, ...where, from: row }), { origin });
  };
  const toggleSearch = () => {
    flushSync(() => change(isSearching ? NO_SEARCH : { tools: true }));
    if (!isSearching) list.current?.querySelector('input')?.focus();
  };

  const card = (entry: Entry, part = '') => {
    const props = { here: placeOf(place, entry.id, part), tools: isSearching, isOwn: entry.isOwn, isNew: entry.isNew };
    // A pack can bring a game that a file had brought before. Then it stands here twice, once for the class.
    const key = entry.isOwn ? `own ${entry.id}` : entry.id;
    if (entry.kind === 'story') return <StoryCard key={key} story={entry.story} {...props} />;
    if (entry.kind === 'lesson') return <LessonCard key={key} lesson={entry.lesson} activities={entry.activities} {...props} />;
    const stars = best.get(entry.id);
    return <GameCard key={key} activity={entry.activity} stars={stars} {...props} isNew={entry.isNew && stars === undefined} />;
  };
  const color = here.world?.palette.primary ?? here.pack?.summary.color;
  const numbers = { story: count(shown, 'story'), lesson: count(shown, 'lesson'), game: count(shown, 'game') };

  return (
    <main className="browse" data-world={color && ''} style={color ? ({ '--world': color } as CSSProperties) : undefined}>
      <ScreenHead onBack={(origin) => void goBack(origin)} title={t(K.allGames)}>
        <RoundButton icon="search" color="white" label={t(S.search)} pressed={isSearching} onClick={toggleSearch} />
        <PlayerBadge />
      </ScreenHead>
      <WorldRow
        worlds={worlds}
        packs={packs.map(({ summary }) => summary)}
        hasNew={parts.some(({ id }) => id === NEWEST)}
        value={{ worldId: here.world?.id ?? '', packId: here.pack?.id ?? '', isNew: here.part?.id === NEWEST, group: here.part?.where.group ?? '' }}
        onChange={choose}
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
                ...(count(all, 'story') > 0 ? [{ value: STORY_KIND, label: t(S.stories) }] : []),
                ...(count(all, 'lesson') > 0 ? [{ value: LESSON_KIND, label: t(S.lessons) }] : []),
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
          {[numbers.story > 0 && tn(STORY_COUNT, numbers.story), numbers.lesson > 0 && tn(LESSONS, numbers.lesson), (numbers.game > 0 || shown.length === 0) && tn(GAMES, numbers.game)]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {here.part?.where.group && <PartHead {...here.part} />}
        {shown.length === 0 ? (
          <EmptyState
            illustration={<Mascot who="one" expression="thinking" />}
            title={t(S.noneTitle)}
            text={t(S.noneText)}
            action={placeOf({ ...place, tools: false, from: '' }) !== placeOf(EVERYTHING) && <Button onClick={() => change({ ...EVERYTHING, from: place.from })}>{t(S.reset)}</Button>}
          />
        ) : isOverview ? (
          <div className="browse-parts">
            {(isWhole ? parts : parts.slice(0, 3)).map(({ id, name, sign, where, entries }) => (
              <Part key={id} id={id} name={name} sign={sign} count={entries.length} onAll={(origin) => void open(id, where, origin)}>
                {oneOfEach(entries, (entry) => (entry.kind === 'game' && !entry.isOwn ? entry.activity.engine.id : entry.id))
                  .slice(0, SHORT)
                  .map((entry) => card(entry, id))}
              </Part>
            ))}
          </div>
        ) : (
          <ul>{(isWhole ? shown : shown.slice(0, FIRST)).map((entry) => card(entry))}</ul>
        )}
      </div>
    </main>
  );
}

