import type { CSSProperties } from 'react';
import type { Sequence } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { Badge, Button, IconButton, Menu, useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { copyOfLesson, lessonActivities } from '../../parts/activities.ts';
import { dateText } from '../../parts/dates.ts';
import { GAMES, S } from './strings.ts';

/** Covers shown for a lesson. */
const COVERS = 4;

/** One lesson: the first games in a row, and what one can do with them. */
export function LessonItem({ lesson }: { lesson: Sequence }) {
  const app = useApp();
  const { t, tn, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const saving = useSaving();
  const name = t(lesson.title) || t(S.noTitle);
  const activities = lessonActivities(app, lesson.id);
  const from = paths.shelf('lessons');

  const attempt = async (work: () => Promise<unknown>) => {
    try {
      await work();
    } catch (error) {
      console.error('The lesson could not be changed.', error);
      toast.error(t(S.failed));
    }
  };
  const remove = () =>
    attempt(async () => {
      const putBack = await app.workshop.removeLesson(lesson.id);
      toast.success(t(S.deleted, { name }), { action: { label: t(S.undo), onAction: () => void putBack() }, duration: 10_000 });
    });
  const duplicate = () =>
    attempt(async () => {
      await app.workshop.saveLesson(copyOfLesson(lesson));
      toast.success(t(S.copied));
    });

  return (
    <li className="mine-lesson" style={{ '--lesson': lesson.color } as CSSProperties}>
      <button type="button" className="mine-lesson-open" aria-label={`${t(S.edit)}: ${name}`} onClick={(event) => void go(paths.lessonEditor(lesson.id), { origin: event })}>
        {activities.slice(0, COVERS).map((activity, index) => (
          <ActivityCover key={`${activity.id}-${index}`} activity={activity} plain className="mine-lesson-cover" />
        ))}
      </button>
      <div className="mine-about">
        <h2>{name}</h2>
        <p>
          {tn(GAMES, activities.length)} · {t(S.changed, { date: dateText(lesson.updatedAt, lang) })}
        </p>
        {lesson.status !== 'published' && (
          <p className="mine-badges">
            <Badge icon="eye-off">{t(S.hidden)}</Badge>
          </p>
        )}
      </div>
      <div className="mine-actions">
        <Button variant="primary" icon="play" disabled={activities.length === 0} onClick={(event) => void go(paths.lesson(lesson.id, from), { origin: event })}>
          {t(S.play)}
        </Button>
        <Button icon="present" disabled={activities.length === 0} onClick={(event) => void go(paths.presentLesson(lesson.id, from), { origin: event })}>
          {t(S.present)}
        </Button>
        <Button icon="edit" onClick={(event) => void go(paths.lessonEditor(lesson.id), { origin: event })}>
          {t(S.edit)}
        </Button>
        <Menu
          label={t(S.more, { name })}
          align="end"
          trigger={<IconButton icon="more" label={t(S.more, { name })} />}
          entries={[
            { label: t(S.export), icon: 'export', hint: t(S.exportHint), disabled: activities.length === 0, onSelect: () => void saving.activities(activities, lesson) },
            { label: t(S.duplicate), icon: 'duplicate', onSelect: () => void duplicate() },
            'line',
            { label: t(S.delete), icon: 'trash', danger: true, onSelect: () => void remove() },
          ]}
        />
      </div>
    </li>
  );
}
