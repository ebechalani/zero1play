import type { CSSProperties } from 'react';
import { Icon, Img } from '@zero1/art';
import type { Activity, Sequence } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import { ActivityCover } from './ActivityCover.tsx';
import './cover.css';

export interface LessonCoverProps {
  lesson: Pick<Sequence, 'cover' | 'color'>;
  /** Its games, in their order. An empty lesson shows places for them. */
  activities: readonly Activity[];
  /** Hides the small sign that tells that this is a lesson. */
  plain?: boolean;
  className?: string;
}

/** The picture of a lesson: its first games side by side. */
export function LessonCover({ lesson, activities, plain = false, className }: LessonCoverProps) {
  const { url } = useFileUrl(lesson.cover);
  const shown = activities.slice(0, 4);
  return (
    <span className={cx('z1-cover', 'z1-cover-lesson', className)} data-count={shown.length} style={{ '--lesson': lesson.color } as CSSProperties} aria-hidden>
      {url ? (
        <Img className="z1-cover-own" src={url} alt="" />
      ) : shown.length === 0 ? (
        <span className="z1-cover-things">
          {[1, 2, 3].map((place) => (
            <span key={place} className="z1-cover-hole" />
          ))}
        </span>
      ) : (
        <span className="z1-cover-games">
          {shown.map((activity, index) => (
            <ActivityCover key={`${activity.id}:${index}`} activity={activity} plain />
          ))}
        </span>
      )}
      {!plain && (
        <span className="z1-cover-sign">
          <Icon name="lesson" />
        </span>
      )}
    </span>
  );
}
