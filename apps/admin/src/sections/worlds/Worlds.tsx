import { useMemo, useState, type CSSProperties } from 'react';
import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { SortableList } from '@zero1/studio';
import { EmptyState, LinkButton, Panel, Toggle } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { useSpot } from '../categories/spot.ts';
import { useOrder } from '../categories/useOrder.ts';
import { CLASSROOM, gamesIn, readyOnes } from './games.ts';
import { SeaMap } from './SeaMap.tsx';
import { P, S } from './strings.ts';
import { useSwitchWorld } from './useSwitchWorld.ts';
import './worlds.css';

export function Screen() {
  const { t, tn, n } = useLocale();
  const items = useItems('world');
  const activities = useItems('activity');
  const sorted = useMemo(() => [...items].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)), [items]);
  const { ordered, move } = useOrder(sorted);
  const switchWorld = useSwitchWorld();
  const [lit, setLit] = useState<string | null>(null);
  useSpot('worlds');
  const counts = useMemo(() => new Map(items.map(({ id }) => [id, readyOnes(gamesIn(activities, id)).length])), [items, activities]);
  const countOf = (id: string) => counts.get(id) ?? 0;

  const add = (
    <LinkButton variant="primary" icon="plus" href="#/worlds/new">
      {t(S.add)}
    </LinkButton>
  );
  if (items.length === 0) return <EmptyState illustration={<Mascot who="one" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} action={add} />;
  return (
    <Page title={t(APP.worlds)} description={t(S.text)} actions={add} className="worlds">
      <div className="worlds-desk">
        <SortableList items={ordered} keyOf={({ id }) => id} nameOf={({ id, data }) => t(data.name) || id} onMove={move} className="world-rows">
          {(world, index, handle) => {
            const { id, data, status } = world;
            const name = t(data.name) || id;
            const count = countOf(id);
            const isAsleep = count === 0 && id !== CLASSROOM;
            return (
              <div className="world-row" data-off={!data.enabled || undefined} style={{ '--world': data.palette.primary } as CSSProperties} onPointerEnter={() => setLit(id)} onPointerLeave={() => setLit(null)} onFocus={() => setLit(id)} onBlur={() => setLit(null)}>
                {handle}
                <a className="world-row-link" href={`#${editorPath('world', id)}`}>
                  <span className="world-row-island">
                    <WorldPicture world={data} isAsleep={isAsleep} />
                    <i>{n(index + 1)}</i>
                  </span>
                  <span className="world-row-text">
                    <strong>{name}</strong>
                    <span>{id === CLASSROOM ? t(S.ownGames) : isAsleep ? t(S.asleep) : [tn(P.games, count), tn(P.discoveries, data.surprises.length)].join(' · ')}</span>
                  </span>
                </a>
                {status !== 'published' && <StatusBadge status={status} />}
                <Toggle label={t(S.onMapOf, { name })} hideLabel checked={data.enabled} onChange={(enabled) => void switchWorld(world, enabled, count)} />
              </div>
            );
          }}
        </SortableList>
        <Panel title={t(S.map)} description={t(S.mapText)} className="worlds-map">
          <SeaMap worlds={ordered} countOf={countOf} lit={lit} />
        </Panel>
      </div>
    </Page>
  );
}
