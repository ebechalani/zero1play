import { useState } from 'react';
import { useLocale } from '@zero1/i18n';
import { ActivityCover } from '@zero1/player';
import { ActivityPicker, SortableList } from '@zero1/studio';
import { Badge, Button, Panel } from '@zero1/ui';
import type { World } from '@zero1/core';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { mustBeThere } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { useOrder } from '../categories/useOrder.ts';
import { movesTo, type Game } from './games.ts';
import { MoveGames } from './MoveGames.tsx';
import { P, S } from './strings.ts';

/** The path of a world: its games in their order. Changes here are saved at once. */
export function GamesHere({ world, games, isSaved }: { world: World; games: readonly Game[]; isSaved: boolean }) {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const activities = useItems('activity');
  const { run, isBusy } = useChanges();
  const { ordered, move } = useOrder(games);
  const [dialog, setDialog] = useState<'bring' | 'move' | null>(null);
  const close = () => setDialog(null);
  const bring = async (ids: string[]) => {
    close();
    const make = () => {
      mustBeThere(workspace, 'world', world.id);
      const chosen = ids.flatMap((id) => workspace.item('activity', id) ?? []);
      return { change: movesTo(world.id, chosen, workspace.all('activity')) };
    };
    await run({ kinds: ['world', 'activity'], make }, ({ after }) => (after.length > 0 ? tn(P.moved, after.length, { name: t(world.name) }) : null));
  };
  const elsewhere = activities.filter(({ data }) => data.worldId !== world.id).map(({ data }) => data);
  return (
    <Panel
      className="games-panel"
      title={t(S.games)}
      description={t(games.length > 0 ? S.gamesText : isSaved ? S.noGames : S.saveFirst)}
      actions={
        isSaved && (
          <>
            {games.length > 0 && (
              <Button size="sm" variant="quiet" onClick={() => setDialog('move')}>
                {t(S.move)}
              </Button>
            )}
            <Button size="sm" icon="plus" loading={isBusy} onClick={() => setDialog('bring')}>
              {t(S.bring)}
            </Button>
          </>
        )
      }
    >
      {games.length > 0 && (
        <SortableList items={ordered} keyOf={({ id }) => id} nameOf={({ id, data }) => t(data.title) || id} onMove={move} className="games">
          {({ id, data, status }, _, handle) => (
            <div className="game-row">
              {data.mastery ? <span /> : handle}
              <a href={`#${editorPath('activity', id)}`}>
                <ActivityCover activity={data} plain />
                <strong>{t(data.title) || id}</strong>
              </a>
              {data.mastery && <Badge tone="purple">{t(S.challenge)}</Badge>}
              {status !== 'published' && <StatusBadge status={status} />}
            </div>
          )}
        </SortableList>
      )}
      <ActivityPicker open={dialog === 'bring'} onClose={close} onPick={(ids) => void bring(ids)} groups={[{ id: 'all', label: t(S.otherWorlds), activities: elsewhere }]} />
      <MoveGames open={dialog === 'move'} world={world} games={games} onClose={close} />
    </Panel>
  );
}
