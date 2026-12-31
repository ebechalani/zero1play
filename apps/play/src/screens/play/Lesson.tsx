import { useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Icon } from '@zero1/art';
import { CharacterView, LibraryProvider } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useApp, useProgress } from '@zero1/runtime';
import { Plate, RoundButton, Stars, ToyButton } from '@zero1/ui';
import { ActivityCover } from '@zero1/player';
import { lessonActivities, lessonOf, pathOf, useLibraryContent } from '../../parts/activities.ts';
import { usePlayer } from '../../parts/players.ts';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSpeak } from '../../app/sound.ts';
import { Missing } from './Missing.tsx';
import { K } from './strings.ts';
import './lesson.css';

/** A lesson as a short path: one game after the other. */
export function Screen() {
  const { lessonId = '' } = useParams();
  const [params] = useSearchParams();
  const app = useApp();
  const library = useLibraryContent();
  const player = usePlayer();
  const { t, n } = useLocale();
  const speak = useSpeak();
  const go = useGo();
  const goBack = useGoBack(paths.home);
  const attempts = useProgress((state) => state.attempts);
  const lesson = lessonOf(app, lessonId);
  const stops = useMemo(() => pathOf(lessonActivities(app, lessonId), attempts), [app, library, lessonId, attempts]);
  const next = stops.find((stop) => stop.state === 'next');
  useEffect(() => {
    if (lesson) void speak(lesson.title);
    // Said once, when the lesson opens.
  }, [lesson?.id]);
  if (!lesson) return <Missing onBack={goBack} />;
  if (!player) return null;

  // With the place where the lesson was opened, so that the way back is still the same after a game.
  const here = paths.lesson(lessonId, params.get('from') ?? undefined);
  const play = (activityId: string, origin: Element) => void go(paths.play(activityId, here), { origin });
  return (
    <LibraryProvider library={library}>
      <main className="lesson" style={{ '--lesson': lesson.color } as React.CSSProperties}>
        <header className="lesson-head">
          <RoundButton icon="back" label={t(K.back)} color="white" onClick={(event) => goBack(event)} />
          <Plate level={1} size="lg" color="yellow">
            {t(lesson.title)}
          </Plate>
        </header>
        {stops.length === 0 ? (
          <p className="lesson-empty">{t(K.emptyLesson)}</p>
        ) : (
          <ol className="lesson-path">
            {stops.map(({ activity, state, stars }, index) => (
              <li key={`${index}:${activity.id}`} data-state={state}>
                <button
                  type="button"
                  className="lesson-stop"
                  disabled={state === 'later'}
                  aria-label={`${t(K.step, { n: n(index + 1), title: t(activity.title) })}${state === 'done' ? `, ${t(K.done)}` : ''}`}
                  onClick={(event) => play(activity.id, event.currentTarget)}
                >
                  <ActivityCover activity={activity} className="lesson-cover" />
                  <span className="lesson-number">{state === 'later' ? <Icon name="lock" /> : n(index + 1)}</span>
                </button>
                <span className="lesson-title">{t(activity.title)}</span>
                <Stars value={stars} size="sm" />
              </li>
            ))}
          </ol>
        )}
        <footer className="lesson-foot">
          <CharacterView id={player.companion} expression={next ? 'waving' : 'celebrating'} className="lesson-friend" />
          {!next && stops.length > 0 && <p className="text-2xl font-semibold">{t(K.allDone)}</p>}
          {next && (
            <ToyButton size="xl" color="leaf" icon="play" onClick={(event) => play(next.activity.id, event.currentTarget)}>
              {t(stops.some((stop) => stop.state === 'done') ? K.goOn : K.start)}
            </ToyButton>
          )}
        </footer>
      </main>
    </LibraryProvider>
  );
}
