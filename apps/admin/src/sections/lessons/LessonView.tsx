import type { CSSProperties } from 'react';
import type { Activity, Sequence } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { R } from '../releases/strings.ts';
import { S } from './strings.ts';

interface LessonViewProps {
  lesson: Sequence;
  /** One for each step. Undefined where the game does not exist any more. */
  games: readonly (Activity | undefined)[];
  onPlay(index: number): void;
}

/** The lesson the way children find it: a path over hills in its colour, with the games as stops. */
export function LessonView({ lesson, games, onPlay }: LessonViewProps) {
  const { t, n } = useLocale();
  const stops = games.flatMap((game, index) => (game ? [{ game, index }] : []));
  return (
    <section className="lesson-view" style={{ '--lesson': lesson.color } as CSSProperties} aria-label={t(S.preview)}>
      <h2>{t(lesson.title) || t(R.untitled)}</h2>
      {stops.length > 0 && (
        <ol>
          {stops.map(({ game, index }, i) => (
            <li key={index}>
              <button type="button" onClick={() => onPlay(index)}>
                <ActivityCover activity={game} plain />
                <span className="sr-only">{t(S.tryFrom, { name: t(game.title) || t(R.untitled) })}</span>
                <i aria-hidden>{n(i + 1)}</i>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
