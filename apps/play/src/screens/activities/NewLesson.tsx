import { LessonCover } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { paths } from '../../app/paths.ts';
import { copyOfLesson, useReadyLessons } from '../../parts/activities.ts';
import { useBeginnings } from './Beginnings.tsx';
import { S } from './strings.ts';

/** A new lesson: an empty one, or a copy of one of ours. */
export function useNewLesson() {
  const app = useApp();
  const ready = useReadyLessons();
  return useBeginnings({
    icon: 'lesson',
    title: S.beginLesson,
    text: S.beginLessonText,
    blank: { cover: <LessonCover lesson={{ cover: null, color: '#2563EB' }} activities={[]} plain />, path: paths.newLesson },
    ours: ready.map(({ lesson, activities }) => ({
      id: lesson.id,
      title: lesson.title,
      cover: <LessonCover lesson={lesson} activities={activities} plain />,
      copy: async () => paths.lessonEditor((await app.workshop.saveLesson(copyOfLesson(lesson))).id),
    })),
  });
}
