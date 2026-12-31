import { useCallback } from 'react';
import { useLocale } from '@zero1/i18n';
import { useConfirm } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { P as KP, S as K } from '../../parts/strings.ts';
import type { useChanges } from '../categories/useChanges.ts';
import { S as L } from '../library/strings.ts';
import { P } from './strings.ts';
import { branchOf, removing, rowOf, type Entry } from './tree.ts';
import { useNameOf } from './useNameOf.ts';
import { closeForm, useShown, view } from './view.ts';

const SHOWN = 6;

/** Deletes an entry with everything below it, after a question that tells what is lost with it. */
export function useDelete(run: ReturnType<typeof useChanges>['run']) {
  const { t, tn } = useLocale();
  const workspace = useWorkspace();
  const { tree, games } = useShown();
  const nameOf = useNameOf();
  const confirm = useConfirm();
  return useCallback(
    async (entry: Entry) => {
      const name = nameOf(entry);
      const linked = games.get(entry.id) ?? [];
      const below = branchOf(entry).length - 1;
      const yes = await confirm({
        title: t(K.deleteTitle, { name }),
        message: (
          <>
            {below > 0 ? `${tn(P.deleteBelow, below)} ${t(L.deleteBack)}` : t(K.deleteText)}
            {linked.length > 0 && (
              <>
                <strong className="delete-links">{tn(P.deleteLinks, linked.length)}</strong>
                <ul className="used-list">
                  {linked.slice(0, SHOWN).map((game) => (
                    <li key={game.id}>{t(game.data.title) || game.id}</li>
                  ))}
                  {linked.length > SHOWN && <li>{tn(KP.more, linked.length - SHOWN)}</li>}
                </ul>
              </>
            )}
          </>
        ),
        confirmLabel: t(K.delete),
        danger: true,
        icon: 'trash',
      });
      if (!yes) return;
      const siblings = rowOf(tree, entry);
      const at = siblings.indexOf(entry);
      const next = siblings[at + 1] ?? siblings[at - 1] ?? entry.parent;
      const { form } = view.getState();
      if (branchOf(entry).some(({ id }) => id === form?.id)) closeForm();
      view.setState({ isHeld: true });
      const isGone = await run({ kinds: ['curriculum', 'activity'], make: () => removing(workspace.all('curriculum'), workspace.all('activity'), entry) }, t(K.deleted, { name }));
      // Whoever has left the page meanwhile is somewhere else.
      view.setState(({ isHeld }) => ({ isHeld: false, wanted: isHeld && isGone && next ? { id: next.id, name: 'more' } : null }));
    },
    [t, tn, workspace, tree, games, nameOf, confirm, run],
  );
}
