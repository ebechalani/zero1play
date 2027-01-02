import { useMemo } from 'react';
import type { Activity } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { moved, SortableList } from '@zero1/studio';
import { Badge, Toggle } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { changeOf } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { R } from '../releases/strings.ts';
import { alongPath, nextOrder, orderAt } from './path.ts';
import { P, S } from './strings.ts';
import { WorldField } from './WorldField.tsx';

interface PlacePanelProps {
  activity: Activity;
  change(next: (activity: Activity) => Activity): void;
}

/** Where children meet a game: its world, and its place among the others on the path there. */
export function PlacePanel({ activity, change }: PlacePanelProps) {
  const { t, tn } = useLocale();
  const { worlds } = useLibrary().catalog;
  const items = useItems('activity');
  const { run } = useChanges();
  const { id, worldId, mastery, isNew } = activity;
  const others = useMemo(() => items.filter((item) => item.id !== id).map(({ data, status }) => ({ ...data, status })), [items, id]);
  const pathOf = (world: string) => others.filter((other) => other.worldId === world).sort(alongPath);
  const world = worlds.find((one) => one.id === worldId);
  const here = world ? pathOf(world.id) : [];
  const path = [...here, activity].sort(alongPath);

  const goTo = (next: string | null) =>
    change((now) => {
      if (!next) return { ...now, worldId: null, mastery: false };
      return { ...now, worldId: next, order: nextOrder(others, next), mastery: now.mastery && !pathOf(next).some((other) => other.mastery) };
    });
  const move = async (from: number, to: number) => {
    // The challenge stays the last one, whatever is moved.
    const next = moved(path, from, to);
    const index = next.indexOf(activity);
    const neighbours = next.filter((stop) => stop !== activity && !stop.mastery) as typeof here;
    let order = orderAt(neighbours, index);
    if (order === null) {
      // Two games share a number. They all get new ones, so that there is room between them.
      const renumbered = await run({ change: neighbours.map((stop, i) => changeOf<'activity'>({ kind: 'activity', id: stop.id }, (data) => ({ ...data, order: i }))) }, t(S.roomMade));
      if (!renumbered) return;
      order = index - 0.5;
    }
    change((now) => ({ ...now, order: order }));
  };
  const challenge = here.find((other) => other.mastery);

  return (
    <div className="place">
      <WorldField value={worldId} onChange={goTo} />
      <Toggle label={t(S.newSign)} help={t(S.newSignText)} checked={isNew} onChange={(on) => change((now) => ({ ...now, isNew: on }))} />
      {!world ? (
        <p className="quiet">{t(S.noWorldText)}</p>
      ) : (
        <>
          <Toggle
            label={t(S.challenge)}
            help={challenge && !mastery ? t(S.challengeTaken, { name: t(challenge.title) }) : t(S.challengeText)}
            checked={mastery}
            disabled={challenge !== undefined && !mastery}
            // Its certificate is won with stars.
            onChange={(on) => change((now) => ({ ...now, mastery: on, ...(on && { rules: { ...now.rules, scoring: 'stars' } }) }))}
          />
          <section>
            <h3>{t(S.pathOf, { name: t(world.name) })}</h3>
            <p className="quiet">{here.length === 0 ? t(S.firstHere) : mastery ? t(S.alwaysLast) : tn(P.dragPath, here.length)}</p>
            <SortableList items={path} keyOf={(stop) => stop.id} nameOf={(stop) => t(stop.title) || stop.id} onMove={(from, to) => void move(from, to)} className="place-path">
              {(stop, _, handle) => {
                const isMe = stop === activity;
                const name = t(stop.title) || t(R.untitled);
                return (
                  <div className="place-stop" data-me={isMe || undefined}>
                    <ActivityCover activity={stop} plain />
                    {isMe ? <strong>{name}</strong> : <a href={`#${editorPath('activity', stop.id)}`}>{name}</a>}
                    {stop.mastery && <Badge tone="purple">{t(S.challengeShort)}</Badge>}
                    {!isMe && stop.status !== 'published' && <StatusBadge status={stop.status} />}
                    {isMe && !mastery && here.length > 0 && handle}
                  </div>
                );
              }}
            </SortableList>
          </section>
        </>
      )}
    </div>
  );
}
