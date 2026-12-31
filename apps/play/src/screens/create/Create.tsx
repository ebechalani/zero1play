import { useMemo, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { newStory, nowIso, type Activity, type Template } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ActivityCover, engineIcon, StoryCover } from '@zero1/player';
import { useApp, useWorkshop } from '@zero1/runtime';
import { sampleOf, useTemplates } from '@zero1/studio';
import { Button } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { useNewLesson } from '../activities/NewLesson.tsx';
import { useNewStory } from '../activities/NewStory.tsx';
import { placeOf } from '../worlds/place.ts';
import { GROUPS, S } from './strings.ts';
import './create.css';

/** Where something new begins: Zero1 Magic, the last game to go on with, stories, lessons, and every kind of game to choose from. */
export function Screen() {
  const { t } = useLocale();
  const go = useGo();
  const goBack = useGoBack(paths.home);
  const templates = useTemplates();
  const last = useWorkshop((state) => state.activities[0]);
  useMusic(null);
  const groups = GROUPS.map((group) => ({ ...group, templates: templates.filter((template) => template.group === group.id) })).filter((group) => group.templates.length > 0);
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
                <strong>{t(last.title) || t(S.noTitle)}</strong>
              </span>
              <Icon name="forward" />
            </button>
          )}
          <Together />
        </div>
        <h2 className="sr-only">{t(S.choose)}</h2>
        {groups.map((group) => (
          <section key={group.id}>
            <h3>{t(group.name)}</h3>
            <ul className="create-grid">
              {group.templates.map((template) => (
                <li key={template.id}>
                  <TemplateCard template={template} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </ToolPage>
  );
}

/** A kind of game, shown with a few pictures it could have. */
function TemplateCard({ template }: { template: Template }) {
  const { engines } = useApp();
  const library = useLibraryContent();
  const { t } = useLocale();
  const go = useGo();
  const { revision } = library;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  const sample = useMemo(() => sampleOf(template, library, engines), [template, library, revision, engines]);
  return (
    <button type="button" className="create-card" onClick={(event) => void go(paths.studioNew(template.id), { origin: event })}>
      {sample && <ActivityCover activity={sample} plain />}
      <strong>
        <Icon name={engineIcon(template.engineId)} />
        {t(template.name)}
      </strong>
      <span>{t(template.description)}</span>
    </button>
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
