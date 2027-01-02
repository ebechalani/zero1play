import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Icon } from '@zero1/art';
import { newStory, nowIso, type Activity } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ActivityCover, StoryCover } from '@zero1/player';
import { useApp, useWorkshop } from '@zero1/runtime';
import { KindsOfGames, sampleOf, useTemplates, type Look } from '@zero1/studio';
import { Button } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { useNewLesson } from '../activities/NewLesson.tsx';
import { useNewStory } from '../activities/NewStory.tsx';
import { placeOf } from '../worlds/place.ts';
import { S } from './strings.ts';
import './create.css';

/** Where something new begins: Zero1 Magic, the last game to go on with, stories, lessons, and every kind of game to choose from. */
export function Screen() {
  const { t } = useLocale();
  const go = useGo();
  const goBack = useGoBack(paths.home);
  const templates = useTemplates();
  const last = useWorkshop((state) => state.activities[0]);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [look, setLook] = useState<Look>(() => ({ words: params.get('words') ?? '', group: params.get('group') ?? '' }));
  useMusic(null);
  const begin = async (templateId: string, origin: Element) => {
    // The way back from the studio leads to the same place.
    const here = new URLSearchParams(Object.entries(look).filter(([, value]) => value));
    await navigate(here.size > 0 ? `${paths.create}?${here}` : paths.create, { replace: true });
    void go(paths.studioNew(templateId), { origin });
  };
  return (
    <ToolPage
      title={t(S.title)}
      home
      onBack={(origin) => void goBack(origin)}
      actions={
        <Button icon="activities" size="lg" onClick={(event) => void go(paths.activities, { origin: event })}>
          {t(S.mine)}
        </Button>
      }
    >
      <div className="create">
        <div className="create-top" data-alone={!last || undefined}>
          <MagicBanner />
          {last && (
            <button type="button" className="create-last" onClick={(event) => void go(paths.studio(last.id), { origin: event })}>
              <ActivityCover activity={last} />
              <span>
                <small>{t(S.goOn)}</small>
                <strong dir="auto">{t(last.title) || t(S.noTitle)}</strong>
              </span>
              <Icon name="forward" />
            </button>
          )}
          <Together />
        </div>
        <h2>{t(S.choose)}</h2>
        <KindsOfGames templates={templates} look={look} onLook={setLook} onChoose={(template, origin) => void begin(template.id, origin)} />
      </div>
    </ToolPage>
  );
}

/** Three games, such as they could be. */
function useSampleGames(): Activity[] {
  const { engines } = useApp();
  const library = useLibraryContent();
  const templates = useTemplates();
  return useMemo(
    () => ['memory-pictures', 'count-objects', 'picture-to-word'].flatMap((id) => templates.find((template) => template.id === id) ?? []).flatMap((template) => sampleOf(template, library, engines) ?? []),
    [templates, library, engines],
  );
}

/** What can be made of games that are there already: one of them for the class, a story that leads through several, or a lesson that puts them in order. */
function Together() {
  const { t } = useLocale();
  const library = useLibraryContent();
  const go = useGo();
  const newOne = { story: useNewStory(), lesson: useNewLesson() };
  const games = useSampleGames();
  const blank = useMemo(() => newStory({ createdAt: nowIso() }), []);
  const story = library.missions().find(({ status }) => status === 'published') ?? blank;
  const way = (cover: ReactNode, name: Phrase, text: Phrase, onClick: (origin: Element) => void) => (
    <li>
      <button type="button" onClick={(event) => onClick(event.currentTarget)}>
        <span className="create-together-show" aria-hidden>
          {cover}
        </span>
        <span>
          <strong>{t(name)}</strong>
          <span>{t(text)}</span>
        </span>
        <Icon name="forward" />
      </button>
    </li>
  );
  return (
    <>
      <ul className="create-together">
        {games[0] && way(<ActivityCover activity={games[0]} plain />, S.ours, S.oursText, (origin) => void go(placeOf({ tools: true, from: paths.create }), { origin }))}
        {way(<StoryCover story={story} plain />, S.story, S.storyText, newOne.story.begin)}
        {way(
          games.map((game) => <ActivityCover key={game.id} activity={game} plain />),
          S.lesson,
          S.lessonText,
          newOne.lesson.begin,
        )}
      </ul>
      {newOne.story.dialog}
      {newOne.lesson.dialog}
    </>
  );
}

/** Shows what Magic does: a few pictures go in, games come out. */
function MagicBanner() {
  const library = useLibraryContent();
  const { t } = useLocale();
  const go = useGo();
  const games = useSampleGames();
  return (
    <section className="create-magic">
      <div>
        <h2>
          <Icon name="magic" />
          {t(S.magic)}
        </h2>
        <p>{t(S.magicText)}</p>
        <Button variant="primary" size="lg" onClick={(event) => void go(paths.magic, { origin: event })}>
          {t(S.magicOpen)}
        </Button>
      </div>
      <div className="create-magic-show" aria-hidden>
        <span>
          {['cow', 'apple', 'star'].map((id) => (
            <Picture key={id} resource={library.resource(id)} still alt="" />
          ))}
        </span>
        <Icon name="forward" />
        <span>
          {games.map((game) => (
            <ActivityCover key={game.id} activity={game} plain />
          ))}
        </span>
      </div>
    </section>
  );
}
