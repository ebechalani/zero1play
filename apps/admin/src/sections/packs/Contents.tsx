import { useMemo, useState, type ReactNode } from 'react';
import { Mascot } from '@zero1/art';
import type { AdminItem, PackItem } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ActivityCover, LessonCover, StoryCover } from '@zero1/player';
import { ActivityPicker } from '@zero1/studio';
import { Button, Dialog, EmptyState, IconButton, Panel } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { S as APP } from '../../app/strings.ts';
import { nameOf } from '../../app/workspace.ts';
import { PicturesField } from '../../parts/PictureField.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { COVER_KINDS } from '../lessons/cover.ts';
import { S as LESSONS } from '../lessons/strings.ts';
import { useGames } from '../lessons/useGames.ts';
import { S as L } from '../library/strings.ts';
import { S } from './strings.ts';

interface ContentsProps {
  pack: PackItem;
  onChange(change: Partial<PackItem>): void;
}

/** What somebody has put into the box. */
export function Contents({ pack, onChange }: ContentsProps) {
  const { t } = useLocale();
  const groups = useGames();
  const activities = useItems('activity') as AdminItem[];
  const lessons = useItems('sequence') as AdminItem[];
  const stories = useItems('mission') as AdminItem[];
  const [picking, setPicking] = useState<'activity' | 'sequence' | 'mission' | null>(null);
  const close = () => setPicking(null);
  const { activityIds, sequenceIds, missionIds, resourceIds } = pack;
  const free = useMemo(() => groups.map((group) => ({ ...group, activities: group.activities.filter(({ id }) => !activityIds.includes(id)) })), [groups, activityIds]);
  const isEmpty = [activityIds, sequenceIds, missionIds, resourceIds].every((ids) => ids.length === 0);
  const staysOut = [
    [activityIds, activities],
    [sequenceIds, lessons],
    [missionIds, stories],
  ].some(([ids, items]) => (ids as string[]).some((id) => ((items as AdminItem[]).find((item) => item.id === id)?.status ?? 'hidden') === 'hidden'));
  return (
    <Panel title={t(S.content)} description={staysOut ? t(S.staysOut) : undefined}>
      {isEmpty && <EmptyState illustration={<Mascot who="one" expression="explaining" />} title={t(S.nothingIn)} text={t(S.nothingInText)} />}
      <Part title={APP.activities} add={S.addActivities} isFirst={isEmpty} onAdd={() => setPicking('activity')}>
        <Things ids={activityIds} items={activities} onChange={(ids) => onChange({ activityIds: ids })} />
      </Part>
      <Part title={LESSONS.lessons} add={S.addLessons} onAdd={() => setPicking('sequence')}>
        <Things ids={sequenceIds} items={lessons} onChange={(ids) => onChange({ sequenceIds: ids })} />
      </Part>
      <Part title={LESSONS.stories} add={S.addStories} onAdd={() => setPicking('mission')}>
        <Things ids={missionIds} items={stories} onChange={(ids) => onChange({ missionIds: ids })} />
      </Part>
      <Part title={S.pictures}>
        <p className="quiet">{t(S.picturesText)}</p>
        <PicturesField label={t(S.pictures)} hideLabel kinds={COVER_KINDS} max={5000} value={resourceIds} onChange={(ids) => onChange({ resourceIds: ids })} />
      </Part>
      <ActivityPicker
        open={picking === 'activity'}
        onClose={close}
        onPick={(ids) => {
          onChange({ activityIds: [...activityIds, ...ids] });
          close();
        }}
        groups={free}
      />
      <ChooseThings title={S.addLessons} open={picking === 'sequence'} items={lessons} chosen={sequenceIds} onClose={close} onChoose={(ids) => onChange({ sequenceIds: ids })} />
      <ChooseThings title={S.addStories} open={picking === 'mission'} items={stories} chosen={missionIds} onClose={close} onChoose={(ids) => onChange({ missionIds: ids })} />
    </Panel>
  );
}

function Part({ title, add, isFirst = false, onAdd, children }: { title: Phrase; add?: Phrase; /** The one to begin with. */ isFirst?: boolean; onAdd?(): void; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className="pack-part">
      <header>
        <h3>{t(title)}</h3>
        {add && (
          <Button size="sm" variant={isFirst ? 'primary' : 'secondary'} icon="plus" onClick={onAdd}>
            {t(add)}
          </Button>
        )}
      </header>
      {children}
    </section>
  );
}

/** A game, a lesson or a story as its cover. */
function Cover({ item }: { item: AdminItem }) {
  const library = useLibrary();
  if (item.kind === 'activity') return <ActivityCover activity={(item as AdminItem<'activity'>).data} plain />;
  if (item.kind === 'mission') return <StoryCover story={(item as AdminItem<'mission'>).data} plain />;
  const lesson = (item as AdminItem<'sequence'>).data;
  return <LessonCover lesson={lesson} activities={lesson.steps.flatMap(({ activityId }) => library.activity(activityId) ?? [])} plain />;
}

function Things({ ids, items, onChange }: { ids: readonly string[]; items: readonly AdminItem[]; onChange(ids: string[]): void }) {
  const { t } = useLocale();
  if (ids.length === 0) return null;
  const known = new Map(items.map((item) => [item.id, item]));
  return (
    <ul className="pack-things">
      {ids.map((id) => {
        const item = known.get(id);
        const name = item ? t(nameOf(item.kind, item.data)) || id : id;
        return (
          <li key={id} data-missing={!item || undefined}>
            {item ? (
              <a href={`#${editorPath(item.kind, id)}`}>
                <Cover item={item} />
                <span>{name}</span>
              </a>
            ) : (
              <span>
                {name}: {t(S.gone)}
              </span>
            )}
            {item && item.status !== 'published' && <StatusBadge status={item.status} />}
            <IconButton size="sm" variant="secondary" icon="close" label={t(K.removeOne, { name })} onClick={() => onChange(ids.filter((one) => one !== id))} />
          </li>
        );
      })}
    </ul>
  );
}

interface ChooseThingsProps {
  title: Phrase;
  open: boolean;
  items: readonly AdminItem[];
  chosen: readonly string[];
  onClose(): void;
  onChoose(ids: string[]): void;
}

/** There are few lessons and stories, so all of them lie on the table. */
function ChooseThings({ title, open, items, chosen, onClose, onChoose }: ChooseThingsProps) {
  const { t } = useLocale();
  const [marked, setMarked] = useState<readonly string[]>(chosen);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setMarked(chosen);
  }
  const toggle = (id: string) => setMarked(marked.includes(id) ? marked.filter((one) => one !== id) : [...marked, id]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t(title)}
      footer={
        <>
          <Button onClick={onClose}>{t(L.cancel)}</Button>
          <Button
            variant="primary"
            onClick={() => {
              onChoose([...marked]);
              onClose();
            }}
          >
            {t(S.apply)}
          </Button>
        </>
      }
    >
      {items.length === 0 && <p className="quiet">{t(S.noneThere)}</p>}
      <ul className="pack-things pack-choose">
        {items
          .filter(({ id, status }) => status !== 'hidden' || chosen.includes(id))
          .map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={marked.includes(item.id)} onClick={() => toggle(item.id)}>
                <Cover item={item} />
                <span>{t(nameOf(item.kind, item.data)) || item.id}</span>
              </button>
              {item.status !== 'published' && <StatusBadge status={item.status} />}
            </li>
          ))}
      </ul>
    </Dialog>
  );
}
