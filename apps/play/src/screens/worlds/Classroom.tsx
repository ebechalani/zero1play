import { bestStars } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp, useProgress, useWorkshop } from '@zero1/runtime';
import { Button } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { ActivityCards, LessonCard, StoryCard } from '../../parts/ActivityCards.tsx';
import { CLASSROOM, lessonActivities } from '../../parts/activities.ts';
import { K, S } from './strings.ts';

/** What teachers and parents made on this device. Children choose freely. */
export function Classroom() {
  const app = useApp();
  const { t } = useLocale();
  const go = useGo();
  const all = useWorkshop((state) => state.activities);
  const lessons = useWorkshop((state) => state.lessons)
    .filter((lesson) => lesson.status === 'published')
    .map((lesson) => ({ lesson, activities: lessonActivities(app, lesson.id) }))
    .filter((one) => one.activities.length > 0);
  const stories = useWorkshop((state) => state.stories).filter((story) => story.status === 'published');
  const best = bestStars(useProgress((state) => state.attempts));
  const activities = all.filter((activity) => activity.status === 'published');
  const here = paths.world(CLASSROOM);

  if (activities.length + lessons.length + stories.length === 0) {
    return (
      <div className="classroom-empty">
        <p className="font-display text-2xl font-semibold">{t(K.classroomEmpty)}</p>
        <p className="mt-2 text-ink-2">{t(S.classroomText)}</p>
        <Button icon="create" variant="primary" className="mt-4" onClick={(event) => void go(paths.create, { origin: event })}>
          {t(S.create)}
        </Button>
      </div>
    );
  }
  return (
    <ActivityCards className="classroom" from={here} items={activities.map((activity) => ({ activity, stars: best.get(activity.id) ?? 0 }))}>
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} from={here} />
      ))}
      {lessons.map(({ lesson, activities: games }) => (
        <LessonCard key={lesson.id} lesson={lesson} activities={games} from={here} />
      ))}
    </ActivityCards>
  );
}
