import { useMemo, useState } from 'react';
import type { World } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Checkbox, Dialog, Field, SelectField } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { S as L } from '../library/strings.ts';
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
  const worlds = useItems('world');
  const activities = useItems('activity');
  const { run } = useChanges();
  const [to, setTo] = useState('');
  const [staying, setStaying] = useState<ReadonlySet<string>>(new Set());
  const name = t(world.name);
  const others = useMemo(() => worlds.filter(({ id }) => id !== world.id && id !== CLASSROOM).sort((a, b) => a.data.order - b.data.order), [worlds, world.id]);
  const target = others.find(({ id }) => id === to) ?? others[0];
  const going = onDelete ? games : games.filter(({ id }) => !staying.has(id));

  const submit = () => {
    if (!target || going.length === 0) return;
    onClose();
    onDelete?.();
    const targetName = t(target.data.name) || target.id;
    const change = movesTo(target.id, going, activities);
    void run({ change, remove: onDelete ? [{ kind: 'world', id: world.id }] : [] }, onDelete ? t(S.gone, { name }) : tn(P.moved, going.length, { name: targetName }));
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
