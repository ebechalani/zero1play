import { useMemo, useState } from 'react';
import type { World } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Checkbox, Dialog, Field, SelectField } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { whereUsed } from '../../app/references.ts';
import { UsedList } from '../../parts/UsedList.tsx';
import { S as L } from '../library/strings.ts';
import { mustBeThere } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { CLASSROOM, gamesIn, movesTo, type Game } from './games.ts';
import { P, S } from './strings.ts';

interface MoveGamesProps {
  open: boolean;
  world: World;
  games: readonly Game[];
  onClose(): void;
  /** Moves all of them and deletes the world. Called before that, because the page of the world goes too. */
  onDelete?(): void;
}

/** Gives the games of a world a new home. */
export function MoveGames({ open, world, games, onClose, onDelete }: MoveGamesProps) {
  const { t, tn, n } = useLocale();
  const workspace = useWorkspace();
  const worlds = useItems('world');
  const activities = useItems('activity');
  const { run } = useChanges();
  const [to, setTo] = useState('');
  const [staying, setStaying] = useState<ReadonlySet<string>>(new Set());
  const name = t(world.name);
  const others = useMemo(() => worlds.filter(({ id }) => id !== world.id && id !== CLASSROOM).sort((a, b) => a.data.order - b.data.order), [worlds, world.id]);
  const target = others.find(({ id }) => id === to) ?? others[0];
  const going = onDelete ? games : games.filter(({ id }) => !staying.has(id));
  // The games get another home. Rewards that are won here and stories that happen here do not.
  const homeless = open && onDelete ? whereUsed(workspace.getState(), workspace.engines, 'world', world.id).filter(({ kind }) => kind === 'reward' || kind === 'mission') : [];

  const submit = () => {
    if (!target || going.length === 0) return;
    onClose();
    onDelete?.();
    const targetName = t(target.data.name) || target.id;
    // Somebody else may have put another game here a moment ago. That comes along when the world goes.
    const make = () => {
      mustBeThere(workspace, 'world', target.id);
      const newest = workspace.all('activity');
      const movers = gamesIn(newest, world.id).filter(({ id }) => onDelete || going.some((game) => game.id === id));
      return { change: movesTo(target.id, movers, newest), remove: onDelete ? [{ kind: 'world' as const, id: world.id }] : [] };
    };
    void run({ kinds: ['world', 'activity'], make }, ({ after }) => {
      if (onDelete) return t(S.gone, { name });
      return after.length > 0 ? tn(P.moved, after.length, { name: targetName }) : null;
    });
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      onSubmit={submit}
      size="sm"
      icon="worlds"
      title={t(S.moveTitle)}
      description={onDelete ? t(S.deleteText, { name }) : t(S.moveText)}
      footer={
        <>
          <Button onClick={onClose}>{t(L.cancel)}</Button>
          <Button type="submit" variant={onDelete ? 'danger' : 'primary'} disabled={!target || going.length === 0}>
            {onDelete ? t(S.moveAndDelete) : tn(P.move, going.length)}
          </Button>
        </>
      }
    >
      <div className="move-games">
        {homeless.length > 0 && (
          <div>
            <UsedList title={t(S.homeless)} users={homeless} />
          </div>
        )}
        <SelectField
          label={t(S.toWorld)}
          icon="worlds"
          value={target?.id ?? ''}
          onChange={setTo}
          options={others.map(({ id, data }) => ({ value: id, label: `${t(data.name) || id} (${n(gamesIn(activities, id).length)})` }))}
        />
        {!onDelete && games.length > 1 && (
          <Field group label={t(S.which)}>
            {games.map(({ id, data }) => (
              <Checkbox
                key={id}
                label={t(data.title) || id}
                checked={!staying.has(id)}
                onChange={(goes) => {
                  const next = new Set(staying);
                  if (goes) next.delete(id);
                  else next.add(id);
                  setStaying(next);
                }}
              />
            ))}
          </Field>
        )}
      </div>
    </Dialog>
  );
}
