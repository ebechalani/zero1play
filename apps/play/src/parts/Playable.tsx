import { ActivityCover, LessonCover, StoryCover } from '@zero1/player';
import { paths } from '../app/paths.ts';
import type { Playable } from './activities.ts';

/** The picture of a game, a lesson or a story. */
export function CoverOf({ what, ...rest }: { what: Playable; plain?: boolean; className?: string }) {
  if (what.kind === 'game') return <ActivityCover activity={what.activity} {...rest} />;
  if (what.kind === 'lesson') return <LessonCover lesson={what.lesson} activities={what.activities} {...rest} />;
  return <StoryCover story={what.story} {...rest} />;
}

/** Where a child plays it. */
export const wayTo = ({ kind, id }: Playable, from?: string): string => (kind === 'game' ? paths.play : kind === 'lesson' ? paths.lesson : paths.story)(id, from);
