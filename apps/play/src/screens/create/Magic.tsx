import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Icon, Mascot } from '@zero1/art';
import {
  ideasForRequest,
  ideasToSequence,
  LANG_INFO,
  matchResources,
  newId,
  nowIso,
  parseTeacherRequest,
  PICTURE_KINDS,
  runMagic,
  themeForRequest,
  unknownTopicWords,
  usedResourceIds,
  type Activity,
  type Idea,
  type MagicMissing,
  type TeacherRequest,
} from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { LEVEL_NAMES, useLocale, YEARS, YEARS_FROM } from '@zero1/i18n';
import { ActivityCover, ENGINE_NAMES, engineIcon } from '@zero1/player';
import { useApp, usePlayLang } from '@zero1/runtime';
import { fitRequest, GapFields, useResourcePicker, useSaveGaps, useStudio, useStudioNotes, type Gap } from '@zero1/studio';
import { Button, Chip, cx, EmptyState, Panel, TextField, useToast } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { CHOSEN, GAMES, MADE, S } from './strings.ts';
import './create.css';

/** Pictures that a request brings, and the most that can be chosen. */
const FOUND = 10;
const MOST = 24;
/** Pictures whose missing facts are asked for at once. */
const ASKED = 6;
const NOTHING: Omit<TeacherRequest, 'topicWords'> = { writtenIn: 'en', count: null, lang: null, age: null, range: null, difficulty: null, engineHints: [], themeHint: null };

/** Zero1 Magic: a few pictures, or a sentence, become every game that is possible with them. */
export function Screen() {
  const app = useApp();
  const library = useLibraryContent();
  const { catalog, revision } = library;
  const { engines, notes } = useStudio();
  const { t, tn, listOf } = useLocale();
  const playLang = usePlayLang();
  const go = useGo();
  const goBack = useGoBack(paths.create);
  const toast = useToast();
  const { pick, picker } = useResourcePicker();
  const [params] = useSearchParams();
  useMusic(null);

  const [words, setWords] = useState('');
  const [request, setRequest] = useState<TeacherRequest | null>(null);
  const [notFound, setNotFound] = useState<string[] | null>(null);
  const [pictures, setPictures] = useState<string[]>(() => {
    const activity = app.workshop.activity(params.get('with') ?? '');
    return activity ? usedResourceIds(activity, engines).filter((id) => PICTURE_KINDS.includes(library.resource(id)?.kind ?? 'sound')) : [];
  });
  /** Null: as Zero1 proposes. */
  const [chosen, setChosen] = useState<ReadonlySet<string> | null>(null);
  const [making, setMaking] = useState(false);

  const lang = request?.lang ?? playLang;
  const theme = request && themeForRequest(request, catalog);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  const resources = useMemo(() => pictures.flatMap((id) => library.resource(id) ?? []), [pictures, library, revision]);
  const { ideas, missing } = useMemo(() => (resources.length < 2 ? { ideas: [], missing: [] } : runMagic({ resources, catalog, engines, lang })), [resources, catalog, engines, lang]);
  const proposed = useMemo(() => new Set(ideasForRequest(ideas, request ?? NOTHING).map(({ id }) => id)), [ideas, request]);
  const marked = chosen ?? proposed;
  const picked = ideas.filter(({ id }) => marked.has(id));

  /** Real activities from ideas, in the order of a lesson. */
  const lessonOf = (from: readonly Idea[], makeId: (prefix: string) => string) => {
    const { sequence, activities } = ideasToSequence(from, { resources, catalog, engines, lang, now: nowIso(), makeId });
    return { sequence, activities: activities.map((activity) => fitRequest(activity, request ?? NOTHING, theme, engines)) };
  };
  const cards = useMemo(
    () =>
      // What Zero1 proposes comes first. Choosing a game does not move it.
      [...ideas.filter(({ id }) => proposed.has(id)), ...ideas.filter(({ id }) => !proposed.has(id))].map((idea) => ({
        idea,
        activity: lessonOf([idea], (prefix) => `${prefix}-preview`).activities[0] as Activity | undefined,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- everything the function reads is here
    [ideas, proposed, request, theme, resources],
  );

  const take = (ids: readonly string[]) => {
    setPictures([...new Set(ids)].slice(0, MOST));
    setChosen(null);
  };
  const read = () => {
    const next = parseTeacherRequest(words);
    const found = matchResources(next, library);
    setRequest(next);
    setNotFound(next.topicWords.length === 0 && pictures.length === 0 ? [] : unknownTopicWords(next, library));
    if (found.length > 0) take(found.slice(0, FOUND).map(({ id }) => id));
    setChosen(null);
  };
  const choose = async () => {
    const ids = await pick({ title: S.choosePictures, kinds: PICTURE_KINDS, min: 2, max: MOST, selected: pictures });
    if (ids) take(ids);
  };
  const toggle = (id: string) => {
    const next = new Set(marked);
    if (!next.delete(id)) next.add(id);
    setChosen(next);
  };
  const make = async (asLesson: boolean) => {
    setMaking(true);
    try {
      const { sequence, activities } = lessonOf(picked, newId);
      for (const activity of activities) await app.workshop.save(activity);
      void notes.touch(pictures).catch(() => {});
      if (asLesson) {
        // Children see it once the teacher has looked at it.
        const lesson = await app.workshop.saveLesson({ ...sequence, status: 'hidden' });
        await go(paths.lessonEditor(lesson.id));
      } else if (activities.length === 1) {
        await go(paths.studio(activities[0].id));
      } else {
        toast.success(tn(MADE, activities.length), { message: t(S.review) });
        await go(paths.activities);
      }
    } catch (error) {
      console.error('The games could not be made.', error);
      toast.error(t(S.failed));
      setMaking(false);
    }
  };

  return (
    <ToolPage title={t(S.magic)} onBack={(origin) => void goBack(origin)}>
      <div className="magic">
        <div className="magic-in">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (words.trim()) read();
            }}
          >
            <TextField label={t(S.request)} help={t(S.requestHelp)} placeholder={t(S.requestHint)} value={words} onChange={setWords} maxLength={200} />
            <Button type="submit" icon="search" disabled={!words.trim()}>
              {t(S.look)}
            </Button>
          </form>
          {request && <Understood request={request} themeName={theme?.name ? t(theme.name) : null} onChange={setRequest} />}
          {notFound && (notFound.length > 0 || resources.length === 0) && (
            <p className="magic-unknown" role="status">
              <Icon name="info" />
              {notFound.length > 0 ? t(S.notFound, { words: listOf(notFound) }) : t(S.askTopic)}
            </p>
          )}

          <section className="magic-pictures">
            <header>
              <h2>{t(S.chosen)}</h2>
              {pictures.length > 0 && (
                <Button size="sm" variant="quiet" onClick={() => take([])}>
                  {t(S.clear)}
                </Button>
              )}
            </header>
            <ul>
              {resources.map((resource) => (
                <li key={resource.id}>
                  <button type="button" aria-label={t(S.removePicture, { name: t(resource.name) })} title={t(resource.name)} onClick={() => take(pictures.filter((id) => id !== resource.id))}>
                    <Picture resource={resource} still alt="" />
                    <Icon name="close" />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="magic-add" onClick={() => void choose()} aria-label={t(S.choosePictures)}>
                  <Icon name="plus" />
                  {resources.length === 0 && t(S.choosePictures)}
                </button>
              </li>
            </ul>
          </section>
          <Sets onTake={take} />
        </div>

        <div className="magic-out">
          {ideas.length === 0 ? (
            <EmptyState
              illustration={<Mascot who="one" expression={resources.length > 1 ? 'thinking' : 'explaining'} />}
              title={t(resources.length > 1 ? S.noIdeas : S.waiting)}
              text={t(resources.length > 1 ? S.noIdeasText : S.waitingText)}
            />
          ) : (
            <>
              <header>
                <h2 role="status">{tn(GAMES, ideas.length)}</h2>
                <Button size="sm" variant="quiet" onClick={() => setChosen(picked.length === ideas.length ? new Set() : new Set(ideas.map(({ id }) => id)))}>
                  {t(picked.length === ideas.length ? S.noneIdeas : S.allIdeas)}
                </Button>
              </header>
              <ul className="magic-ideas">
                {cards.map(({ idea, activity }) => (
                  <li key={idea.id}>
                    <button type="button" aria-pressed={marked.has(idea.id)} onClick={() => toggle(idea.id)}>
                      {activity && <ActivityCover activity={activity} plain />}
                      <span className="magic-check">
                        <Icon name="check" />
                      </span>
                      <strong>
                        <Icon name={engineIcon(idea.engineId)} />
                        {t(idea.title)}
                      </strong>
                      <span>{t(idea.reason)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {missing.length > 0 && <Missing key={missing.map(({ resourceId }) => resourceId).join()} missing={missing} />}
        </div>

        <footer className={cx('magic-foot', ideas.length === 0 && 'invisible')}>
          <p>
            <strong role="status">{tn(CHOSEN, picked.length)}</strong>
            <span>{t(S.review)}</span>
          </p>
          <Button size="lg" variant={picked.length > 1 ? 'secondary' : 'primary'} disabled={picked.length === 0 || making} onClick={() => void make(false)}>
            {t(picked.length > 1 ? S.makeGames : S.openOne)}
          </Button>
          {picked.length > 1 && (
            <Button size="lg" variant="primary" icon="lesson" loading={making} onClick={() => void make(true)}>
              {t(S.makeLesson)}
            </Button>
          )}
        </footer>
      </div>
      {picker}
    </ToolPage>
  );
}

/** What the sentence said, to be corrected. */
function Understood({ request, themeName, onChange }: { request: TeacherRequest; themeName: string | null; onChange(request: TeacherRequest): void }) {
  const { t, tn, n, listOf } = useLocale();
  const { age, range, difficulty, count, engineHints } = request;
  const facts: { key: keyof TeacherRequest; label: string }[] = [
    ...(count ? [{ key: 'count' as const, label: tn(GAMES, count) }] : []),
    ...(range ? [{ key: 'range' as const, label: t(S.numbers, { from: n(range[0]), to: n(range[1]) }) }] : []),
    ...(age ? [{ key: 'age' as const, label: age[0] === age[1] ? tn(YEARS, age[0]) : tn(YEARS_FROM, age[1], { from: n(age[0]) }) }] : []),
    ...(difficulty ? [{ key: 'difficulty' as const, label: t(LEVEL_NAMES[difficulty]) }] : []),
    ...(request.lang ? [{ key: 'lang' as const, label: LANG_INFO[request.lang].nativeName }] : []),
    ...(themeName ? [{ key: 'themeHint' as const, label: themeName }] : []),
    ...(engineHints.length > 0 ? [{ key: 'engineHints' as const, label: listOf(engineHints.map((id) => t(ENGINE_NAMES[id]))) }] : []),
  ];
  if (facts.length === 0) return null;
  return (
    <section className="magic-understood" aria-label={t(S.understood)}>
      <h3>{t(S.understood)}</h3>
      {facts.map(({ key, label }) => (
        <Chip key={key} label={label} onRemove={() => onChange({ ...request, [key]: key === 'engineHints' ? [] : null })} />
      ))}
    </section>
  );
}

/** Ready-made sets of the library, and the teacher's own. */
function Sets({ onTake }: { onTake(ids: readonly string[]): void }) {
  const library = useLibraryContent();
  const own = useStudioNotes((state) => state.collections);
  const { t } = useLocale();
  const sets = [...own, ...library.catalog.collections]
    .map((set) => ({ ...set, resourceIds: set.resourceIds.filter((id) => library.resource(id)) }))
    .filter((set) => set.resourceIds.length > 1);
  if (sets.length === 0) return null;
  return (
    <section className="magic-sets">
      <h2>{t(S.orSet)}</h2>
      <ul>
        {sets.map((set) => (
          <li key={set.id}>
            <button type="button" style={{ background: `color-mix(in srgb, ${set.color} 14%, white)` }} onClick={() => onTake(set.resourceIds)}>
              <Picture resource={library.resource(set.resourceIds[0])} still alt="" />
              {t(set.name)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Asks for the few facts that would make more games possible. */
function Missing({ missing }: { missing: readonly MagicMissing[] }) {
  const { t } = useLocale();
  const save = useSaveGaps();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const gaps = missing.slice(0, ASKED).map<Gap>(({ resourceId, gaps }) => ({
    resourceId,
    fields: gaps.map(({ field }) => field),
    unlocks: gaps.flatMap(({ unlocks }) => unlocks).filter((text, index, all) => all.findIndex((other) => t(other) === t(text)) === index),
  }));
  return (
    <Panel
      className="magic-missing"
      title={t(S.missing)}
      description={t(S.missingText)}
      actions={
        open ? undefined : (
          <Button icon="edit" onClick={() => setOpen(true)}>
            {t(S.complete)}
          </Button>
        )
      }
    >
      {open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save(gaps, values);
          }}
        >
          <GapFields gaps={gaps} values={values} onChange={setValues} />
          <p>
            <Button onClick={() => setOpen(false)}>{t(S.later)}</Button>
            <Button type="submit" variant="primary">
              {t(S.save)}
            </Button>
          </p>
        </form>
      )}
    </Panel>
  );
}
