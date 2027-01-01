import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Icon, type IconName } from '@zero1/art';
import { duplicateStory, isPrintable, LANG_INFO, storyLangs, type Activity, type Lang, type Mission, type Sequence } from '@zero1/core';
import { useLocale, YEARS_FROM } from '@zero1/i18n';
import { ActivityCover, LessonCover, NewSign, StoryCover } from '@zero1/player';
import { useApp, usePlayLang, useProgress } from '@zero1/runtime';
import { Badge, IconButton, Menu, Stars, useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { copyOfLesson, languagesOf, titleOf } from '../../parts/activities.ts';
import { NOTE } from './place.ts';
import { GAMES, S } from './strings.ts';

export interface Shown {
  /** The address of this card, to come back to. */
  here: string;
  /** Shows the menu for grown-ups. Children get nothing but the picture that starts the game. */
  tools: boolean;
  /** It was made on this device. A teacher changes it as it is, and nothing is copied. */
  isOwn?: boolean;
  /** Carries the sign "New". */
  isNew?: boolean;
}

interface CardProps extends Shown {
  item: Pick<Activity, 'id' | 'title' | 'ageRange'>;
  cover: ReactNode;
  /** The address that plays it. */
  to: string;
  languages: readonly Lang[];
  /** What a child has reached. Without it the ages are shown. */
  reached?: ReactNode;
  /** Where else it can be opened. */
  entries?: { label: string; icon: IconName; to: string }[];
  /** The address where the teacher changes it. */
  editor: string;
  /** Copies it for the teacher, and answers with the address where the copy can be changed. */
  onCopy(): Promise<string>;
}

function Card({ item, cover, isNew, isOwn, here, tools, to, languages, reached, entries = [], editor, onCopy }: CardProps) {
  const go = useGo();
  const navigate = useNavigate();
  const toast = useToast();
  const { t, tn, n } = useLocale();
  const lang = usePlayLang();
  const [from, until] = item.ageRange;
  const open = async (address: string, origin?: Element) => {
    // The button of the device for going back leads to this card, too.
    await navigate(here, { replace: true, state: NOTE });
    void go(address, { origin });
  };
  const makeOwn = async () => {
    try {
      await open(await onCopy());
    } catch (error) {
      console.error('The copy could not be saved.', error);
      toast.error(t(S.notCopied));
    }
  };
  return (
    <li className="browse-card" data-id={item.id}>
      <button type="button" className="browse-open" onClick={(event) => void open(to, event.currentTarget)}>
        {cover}
        <span className="browse-title">{t(item.title)}</span>
        {isNew && <NewSign className="browse-sign" />}
      </button>
      <div className="browse-foot">
        <div className="browse-facts">
          {reached || <span>{tn(YEARS_FROM, until, { from: n(from) })}</span>}
          {!languages.includes(lang) && languages.map((other) => <Badge key={other}>{LANG_INFO[other].nativeName}</Badge>)}
        </div>
        {tools && (
          <Menu
            label={t(S.more, { title: t(item.title) })}
            align="end"
            trigger={<IconButton icon="more" label={t(S.more, { title: t(item.title) })} />}
            entries={[
              ...[{ label: t(S.play), icon: 'play' as const, to }, ...entries].map((entry) => ({ label: entry.label, icon: entry.icon, onSelect: () => void open(entry.to) })),
              'line',
              isOwn ? { label: t(S.change), icon: 'edit', onSelect: () => void open(editor) } : { label: t(S.ownVersion), icon: 'duplicate', onSelect: () => void makeOwn() },
            ]}
          />
        )}
      </div>
    </li>
  );
}

export function GameCard({ activity, stars, here, ...shown }: { activity: Activity; stars: number | undefined } & Shown) {
  const app = useApp();
  const { t } = useLocale();
  return (
    <Card
      {...shown}
      item={activity}
      cover={<ActivityCover activity={activity} className="browse-cover" />}
      here={here}
      to={paths.play(activity.id, here)}
      languages={activity.languages}
      reached={stars !== undefined && <Stars value={stars} size="sm" />}
      entries={[
        { label: t(S.present), icon: 'present', to: paths.present(activity.id, here) },
        ...(isPrintable(activity, app.engines) ? [{ label: t(S.print), icon: 'print' as const, to: paths.worksheet(activity.id, here) }] : []),
      ]}
      editor={paths.studio(activity.id)}
      onCopy={async () => paths.studio((await app.workshop.duplicate(activity)).id)}
    />
  );
}

export function StoryCard({ story, here, ...shown }: { story: Mission } & Shown) {
  const app = useApp();
  const isDone = useProgress((state) => state.missionsDone.includes(story.id));
  return (
    <Card
      {...shown}
      item={{ ...story, title: titleOf(story) }}
      cover={<StoryCover story={story} className="browse-cover" />}
      here={here}
      to={paths.story(story.id, here)}
      languages={storyLangs(story)}
      reached={isDone && <Icon name="star" />}
      editor={paths.storyEditor(story.id)}
      onCopy={async () => paths.storyEditor((await app.workshop.saveStory(duplicateStory(story))).id)}
    />
  );
}

export function LessonCard({ lesson, activities, here, ...shown }: { lesson: Sequence; activities: Activity[] } & Shown) {
  const app = useApp();
  const { t, tn } = useLocale();
  return (
    <Card
      {...shown}
      item={lesson}
      cover={<LessonCover lesson={lesson} activities={activities} className="browse-cover" />}
      here={here}
      to={paths.lesson(lesson.id, here)}
      languages={languagesOf(activities)}
      reached={<span>{tn(GAMES, activities.length)}</span>}
      entries={[{ label: t(S.present), icon: 'present', to: paths.presentLesson(lesson.id, here) }]}
      editor={paths.lessonEditor(lesson.id)}
      onCopy={async () => paths.lessonEditor((await app.workshop.saveLesson(copyOfLesson(lesson))).id)}
    />
  );
}
