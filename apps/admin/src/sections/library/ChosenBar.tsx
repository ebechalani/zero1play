import { useMemo, useState } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, IconButton, Menu, useConfirm, useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { whereUsed } from '../../app/references.ts';
import { nameOf } from '../../app/workspace.ts';
import { P as MORE, S as K } from '../../parts/strings.ts';
import { CollectDialog } from './collect.tsx';
import type { Thing } from './find.ts';
import { thingsOf } from './save.ts';
import { P, S } from './strings.ts';
import { Together } from './Together.tsx';
import { useChange } from './useChange.ts';
import type { Selection } from './useSelection.ts';

interface ChosenBarProps {
  /** Everything in the list now. */
  found: readonly Thing[];
  selection: Selection;
  /** Shows only the chosen ones in the table of names. */
  onNames?(): void;
}

/** What can be done with everything that is chosen. It floats above the end of the list. */
export function ChosenBar({ found, selection, onNames }: ChosenBarProps) {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const change = useChange();
  const remove = useRemoveMany();
  const [dialog, setDialog] = useState<'change' | 'collect' | null>(null);
  const ids = [...selection.chosen];
  // `found` is new after every save, so the things here are never old versions.
  const things = useMemo(() => thingsOf(workspace, selection.chosen), [selection.chosen, workspace, found]);
  const outOfSight = things.length - found.filter(({ id }) => selection.chosen.has(id)).length;
  if (things.length === 0) return null;
  const removeAll = () => void remove(things).then((gone) => selection.set(ids.filter((id) => !gone.includes(id))));
  const collect = () => setDialog('collect');
  const states = (['published', 'draft', 'hidden'] as const).map((status) => ({
    label: t(K[status]),
    hint: t(K[`${status}Help`]),
    checked: things.every((thing) => thing.status === status),
    onSelect: () => void change(ids, (thing) => ({ ...thing, status })),
  }));
  // With little room everything but the first button moves into a menu.
  return (
    <div className="library-chosen" role="region" aria-label={t(S.chosenBar)}>
      <IconButton icon="close" label={t(S.chooseNone)} onClick={() => selection.set([])} />
      <div role="status">
        <strong>{tn(P.chosen, things.length)}</strong>
        {outOfSight > 0 && <span>{tn(P.outOfSight, outOfSight)}</span>}
      </div>
      <Button variant="primary" onClick={() => setDialog('change')}>
        {t(S.changeTogether)}
      </Button>
      <span className="library-chosen-all">
        {onNames && <Button onClick={onNames}>{t(S.writeNames)}</Button>}
        <Button onClick={collect}>{t(S.addTo)}</Button>
        <Menu label={t(K.status)} side="top" trigger={<Button iconEnd="chevron-up">{t(K.status)}</Button>} entries={states} />
        <IconButton icon="trash" variant="secondary" label={t(K.delete)} onClick={removeAll} />
      </span>
      <Menu
        label={t(K.more)}
        side="top"
        align="end"
        trigger={<IconButton icon="more" variant="secondary" className="library-chosen-more" label={t(K.more)} />}
        entries={[
          ...states,
          'line',
          onNames && { label: t(S.writeNames), icon: 'list', onSelect: onNames },
          { label: t(S.addTo), icon: 'collection', onSelect: collect },
          { label: t(K.delete), icon: 'trash', danger: true, onSelect: removeAll },
        ]}
      />

      {dialog === 'change' && (
        <Together things={things} onDone={() => setDialog(null)}>
          {(form, buttons) => (
            <Dialog open onClose={() => setDialog(null)} size="lg" title={t(S.changeTogether)} description={tn(P.chosen, things.length)} className="library-together" footer={buttons}>
              {form}
            </Dialog>
          )}
        </Together>
      )}
      <CollectDialog thingIds={ids} open={dialog === 'collect'} onClose={() => setDialog(null)} />
    </div>
  );
}

const SHOWN = 6;
/** Deletes things after a question that names those which are still used. Returns the ids that are gone. */
export function useRemoveMany() {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const confirm = useConfirm();
  const attempt = useAttempt();
  const toast = useToast();
  return async (things: readonly Thing[]): Promise<string[]> => {
    const goes = new Set(things.map(({ id }) => id));
    const used = things.flatMap((thing) => {
      // Two things that are deleted together do not miss each other.
      const users = whereUsed(workspace.getState(), workspace.engines, 'resource', thing.id).filter(({ kind, id }) => kind !== 'resource' || !goes.has(id));
      return users.length > 0 ? [{ thing, users }] : [];
    });
    const yes = await confirm({
      title: tn(P.deleteMany, things.length),
      message: (
        <>
          {used.length > 0 && (
            <>
              <strong>{t(S.stillUsed)}</strong>
              <ul className="used-list">
                {used.slice(0, SHOWN).map(({ thing, users }) => (
                  <li key={thing.id}>
                    {t(nameOf('resource', thing.data)) || thing.id} <small>({tn(P.usedIn, users.length)})</small>
                  </li>
                ))}
                {used.length > SHOWN && <li>{tn(MORE.more, used.length - SHOWN)}</li>}
              </ul>
              <p>{t(S.hideInstead)}</p>
            </>
          )}
          {things.some(({ status }) => status !== 'draft') && `${t(S.deleteLater)} `}
          {t(S.deleteBack)}
        </>
      ),
      confirmLabel: t(K.delete),
      danger: true,
      icon: 'trash',
    });
    if (!yes) return [];
    await attempt(() => workspace.remove(things as readonly AdminItem[]));
    const gone = things.filter(({ id }) => !workspace.item('resource', id)).map(({ id }) => id);
    if (gone.length > 0) toast.success(tn(P.deleted, gone.length));
    return gone;
  };
}
