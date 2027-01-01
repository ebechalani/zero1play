import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';
import type { Activity, Mission, Sequence } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, LessonCover, NewSign, StoryCover } from '@zero1/player';
import { useProgress } from '@zero1/runtime';
import { cx, Stars } from '@zero1/ui';
import { useGo } from '../app/navigation.ts';
import { paths } from '../app/paths.ts';
import './activity-cards.css';

export interface ActivityCardsProps {
  /** `stars` is 0 as long as an activity was not finished. */
  items: { activity: Activity; stars: number }[];
  /** Where the child comes back to. */
  from: string;
  /** Cards before the activities, such as stories and lessons. */
  children?: ReactNode;
  className?: string;
}

/** Activities a child chooses from freely: a picture, the name, the stars. */
export function ActivityCards({ items, from, children, className }: ActivityCardsProps) {
  const { t } = useLocale();
  const go = useGo();
  return (
    <ul className={cx('activity-cards', className)}>
      {children}
      {items.map(({ activity, stars }) => (
        <li key={activity.id}>
          <button type="button" className="activity-card" onClick={(event) => void go(paths.play(activity.id, from), { origin: event })}>
            <ActivityCover activity={activity} className="activity-card-cover" />
            <span>{t(activity.title)}</span>
            {stars > 0 && <Stars value={stars} size="sm" />}
            {stars === 0 && activity.isNew && <NewSign className="activity-card-new" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A story among the activities. It has a star when a child was at its end. */
export function StoryCard({ story, from }: { story: Mission; from: string }) {
  const { t } = useLocale();
  const go = useGo();
  const isDone = useProgress((state) => state.missionsDone.includes(story.id));
  return (
    <li>
      <button type="button" className="activity-card activity-card-story" onClick={(event) => void go(paths.story(story.id, from), { origin: event })}>
        <StoryCover story={story} className="activity-card-cover" />
        <span>{t(story.title)}</span>
        {isDone && <Icon name="star" className="activity-card-star" />}
      </button>
    </li>
  );
}

/** A lesson among the activities: a row of games, and how many there are. */
export function LessonCard({ lesson, activities, from }: { lesson: Sequence; activities: readonly Activity[]; from: string }) {
  const { t, n } = useLocale();
  const go = useGo();
  return (
    <li>
      <button type="button" className="activity-card activity-card-lesson" onClick={(event) => void go(paths.lesson(lesson.id, from), { origin: event })}>
        <LessonCover lesson={lesson} activities={activities} plain className="activity-card-cover" />
        <span>{t(lesson.title)}</span>
        <span className="activity-card-count">
          <Icon name="lesson" />
          {n(activities.length)}
        </span>
      </button>
    </li>
  );
}
