import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import type { AdminItem } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { Button, Dialog, IconButton, Menu, useConfirm, useToast } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { whereUsed } from '../../app/references.ts';
import { nameOf } from '../../app/workspace.ts';
import { KINDS, P as MORE, S as K } from '../../parts/strings.ts';
import { useChangeItems } from '../../parts/useChangeItems.ts';
import { P as LP, S as L } from '../library/strings.ts';
import type { Selection } from '../library/useSelection.ts';
import { mustBeThere } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { CLASSROOM, movesTo, type Game } from '../worlds/games.ts';
import { P, S } from './strings.ts';

/** What can be done with all games that are chosen. It floats above the end of the list. */
export function ChosenBar({ found, selection }: { found: readonly Game[]; selection: Selection }) {
  const { t, tn } = useLocale();
  const navigate = useNavigate();
  const toast = useToast();
  const workspace = useWorkspace();
  const all = useItems('activity');
  const { run } = useChanges();
  const change = useChangeItems('activity', useCallback((count: number) => tn(P.changed, count), [tn]));
  const remove = useRemoveMany();
  const [isMoving, setIsMoving] = useState(false);
  const chosen = all.filter(({ id }) => selection.chosen.has(id));
  if (chosen.length === 0) return null;
  // In the order of the list, which is what people see.
  const ids = [...found.filter(({ id }) => selection.chosen.has(id)).map(({ id }) => id), ...chosen.filter((game) => !found.includes(game)).map(({ id }) => id)];
  const outOfSight = chosen.length - found.filter(({ id }) => selection.chosen.has(id)).length;

  const moveTo = (worldId: string | null) => {
    setIsMoving(false);
    const make = () => {
      if (worldId !== null) mustBeThere(workspace, 'world', worldId);
      const chosenOnes = ids.flatMap((id) => workspace.item('activity', id) ?? []);
      return { change: movesTo(worldId, chosenOnes, workspace.all('activity')) };
    };
    void run({ kinds: ['world', 'activity'], make }, ({ after }) => {
      if (after.length > 0) return tn(P.changed, after.length);
      toast.info(t(L.nothingChanged));
      return null;
    });
  };
  const states = (['published', 'draft', 'hidden'] as const).map((status) => ({
    label: t(K[status]),
    hint: t(K[`${status}Help`]),
    checked: chosen.every((game) => game.status === status),
    onSelect: () => void change(ids, (game) => ({ ...game, status })),
  }));
  const homes = ([true, false] as const).map((inCore) => ({
    label: t(inCore ? K.inCore : L.onlyPacks),
    checked: chosen.every((game) => game.inCore === inCore),
    onSelect: () => void change(ids, (game) => ({ ...game, inCore })),
  }));
  // What is on everywhere is taken off. Otherwise everything gets it.
  const areNew = chosen.every(({ data }) => data.isNew);
  const sign = { label: t(S.newSign), hint: t(S.newSignText), checked: areNew, onSelect: () => void change(ids, (game) => ({ ...game, data: { ...game.data, isNew: !areNew } })) };
  const removeAll = () => void remove(chosen).then((gone) => selection.set(ids.filter((id) => !gone.includes(id))));
  const makeLesson = () => void navigate(`/lessons/new?with=${ids.map(encodeURIComponent).join()}`);
  return (
    <div className="games-chosen" role="region" aria-label={t(L.chosenBar)}>
      <IconButton icon="close" label={t(L.chooseNone)} onClick={() => selection.set([])} />
      <div role="status">
        <strong>{tn(P.chosen, chosen.length)}</strong>
        {outOfSight > 0 && <span>{tn(LP.outOfSight, outOfSight)}</span>}
      </div>
      <Button variant="primary" icon="worlds" onClick={() => setIsMoving(true)}>
        {t(S.toWorld)}
      </Button>
      <span className="games-chosen-all">
        <Menu label={t(K.status)} side="top" trigger={<Button iconEnd="chevron-up">{t(K.status)}</Button>} entries={states} />
        <Menu label={t(K.visibility)} side="top" trigger={<Button iconEnd="chevron-up">{t(K.visibility)}</Button>} entries={[...homes, 'line', sign]} />
        <Button onClick={makeLesson}>{t(S.makeLesson)}</Button>
        <IconButton icon="trash" variant="secondary" label={t(K.delete)} onClick={removeAll} />
      </span>
      <Menu
        label={t(K.more)}
        side="top"
        align="end"
        trigger={<IconButton icon="more" variant="secondary" className="games-chosen-more" label={t(K.more)} />}
        entries={[...states, 'line', ...homes, 'line', sign, 'line', { label: t(S.makeLesson), icon: 'lesson', onSelect: makeLesson }, { label: t(K.delete), icon: 'trash', danger: true, onSelect: removeAll }]}
      />
      <WorldDialog open={isMoving} onClose={() => setIsMoving(false)} onChoose={moveTo} />
    </div>
  );
}

function WorldDialog({ open, onClose, onChoose }: { open: boolean; onClose(): void; onChoose(worldId: string | null): void }) {
  const { t } = useLocale();
  const { worlds } = useLibrary().catalog;
  return (
    <Dialog open={open} onClose={onClose} title={t(S.toWorld)} description={t(S.toWorldText)} size="lg">
      <ul className="games-islands">
        {worlds
          .filter(({ id }) => id !== CLASSROOM)
          .map((world) => (
            <li key={world.id}>
              <button type="button" onClick={() => onChoose(world.id)}>
                <WorldPicture world={world} still />
                {t(world.name) || world.id}
              </button>
            </li>
          ))}
        <li>
          <button type="button" onClick={() => onChoose(null)}>
            {t(S.noWorld)}
          </button>
        </li>
      </ul>
    </Dialog>
  );
}

const SHOWN = 6;
/** Deletes games after a question that names those which are still used. Returns the ids that are gone. */
function useRemoveMany() {
  const { t, tn, listOf } = useLocale();
  const workspace = useWorkspace();
  const confirm = useConfirm();
  const attempt = useAttempt();
  const toast = useToast();
  return async (games: readonly Game[]): Promise<string[]> => {
    const used = games.flatMap((game) => {
      const users = whereUsed(workspace.getState(), workspace.engines, 'activity', game.id);
      return users.length > 0 ? [{ game, users }] : [];
    });
    const calls = (item: AdminItem) => `${t(nameOf(item.kind, item.data)) || item.id} (${t(KINDS[item.kind])})`;
    const yes = await confirm({
      title: tn(P.deleteMany, games.length),
      message: (
        <>
          {used.length > 0 && (
            <>
              <strong>{t(S.stillUsed)}</strong>
              <ul className="used-list">
                {used.slice(0, SHOWN).map(({ game, users }) => (
                  <li key={game.id}>
                    {t(game.data.title) || game.id} <small>{listOf(users.slice(0, 3).map(calls))}</small>
                  </li>
                ))}
                {used.length > SHOWN && <li>{tn(MORE.more, used.length - SHOWN)}</li>}
              </ul>
            </>
          )}
          {t(L.deleteBack)}
        </>
      ),
      confirmLabel: t(K.delete),
      danger: true,
      icon: 'trash',
    });
    if (!yes) return [];
    await attempt(() => workspace.remove(games));
    const gone = games.filter(({ id }) => !workspace.item('activity', id)).map(({ id }) => id);
    if (gone.length > 0) toast.success(tn(P.deleted, gone.length));
    return gone;
  };
}
