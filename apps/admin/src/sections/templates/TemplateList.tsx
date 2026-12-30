import { useMemo, type ReactNode } from 'react';
import { Icon, Mascot } from '@zero1/art';
import type { AdminItem } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, engineIcon } from '@zero1/player';
import { SortableList } from '@zero1/studio';
import { Badge, EmptyState, Toggle } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { useListTools } from '../../parts/useListTools.tsx';
import { gameName, GROUPS } from '../activities/strings.ts';
import { changeOf } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { useOrder } from '../categories/useOrder.ts';
import { P as W } from '../worlds/strings.ts';
import { coverOf } from './showing.ts';
import { S } from './strings.ts';

type Item = AdminItem<'template'>;

/** All templates in the order in which teachers see them. */
export function TemplateList() {
  const { t } = useLocale();
  const items = useItems('template');
  const activities = useItems('activity');
  const sorted = useMemo(() => [...items].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)), [items]);
  const { ordered, move } = useOrder(sorted);
  const { found, tools, nothing, isFiltered } = useListTools(ordered);
  const counts = useMemo(() => {
    const all = new Map<string, number>();
    for (const { data } of activities) if (data.templateId) all.set(data.templateId, (all.get(data.templateId) ?? 0) + 1);
    return all;
  }, [activities]);
  const row = (item: Item, handle?: ReactNode) => <TemplateRow item={item} games={counts.get(item.id) ?? 0} handle={handle} />;

  if (items.length === 0) return <EmptyState illustration={<Mascot who="one" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} />;
  return (
    <div className="template-list">
      {tools}
      {found.length === 0 && nothing}
      {isFiltered ? (
        <ul className="template-rows">
          {found.map((item) => (
            <li key={item.id}>{row(item)}</li>
          ))}
        </ul>
      ) : (
        <SortableList items={ordered} keyOf={({ id }) => id} nameOf={({ id, data }) => t(data.name) || id} onMove={move} className="template-rows">
          {(item, _, handle) => row(item, handle)}
        </SortableList>
      )}
    </div>
  );
}

function TemplateRow({ item, games, handle }: { item: Item; games: number; handle: ReactNode }) {
  const { t, tn } = useLocale();
  const library = useLibrary();
  const { engines } = useWorkspace();
  const { run } = useChanges();
  const { id, data, status } = item;
  const { revision } = library;
  // The revision stands for the content.
  const cover = useMemo(() => coverOf(data, { library, engines }), [data, library, revision, engines]);
  const name = t(data.name) || id;
  const group = GROUPS.find((one) => one.id === data.group);
  const offer = (enabled: boolean) => run({ change: [changeOf(item, (now) => ({ ...now, enabled }))] }, t(enabled ? S.turnedOn : S.turnedOff, { name }));
  return (
    <div className="template-row" data-off={!data.enabled || undefined}>
      {handle}
      <a href={`#${editorPath('template', id)}`}>
        {cover ? <ActivityCover activity={cover} plain /> : <span className="z1-cover" />}
        <span className="template-name">
          <strong>{name}</strong>
          {status !== 'published' ? <StatusBadge status={status} /> : !data.enabled && <Badge>{t(S.off)}</Badge>}
        </span>
        <span className="template-facts">
          <span>
            <Icon name={engineIcon(data.engineId)} />
            {t(gameName(data.engineId))}
          </span>
          <span>{t(group?.name)}</span>
          <span>{tn(W.games, games)}</span>
        </span>
      </a>
      <Toggle label={t(S.offeredOf, { name })} hideLabel checked={data.enabled} onChange={(enabled) => void offer(enabled)} />
    </div>
  );
}
