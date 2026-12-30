import { useLocale } from '@zero1/i18n';
import { IconButton, Menu } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { useChanges } from '../categories/useChanges.ts';
import { S } from './strings.ts';
import { adopting, levelsBelow, type Entry } from './tree.ts';
import { useDelete } from './useDelete.tsx';
import { ask, openForm } from './view.ts';

/** Everything that can be done with an entry. */
export function EntryMenu({ entry, name, hasGames }: { entry: Entry; name: string; hasGames: boolean }) {
  const { t } = useLocale();
  const { run, isBusy } = useChanges();
  const remove = useDelete(run);
  const { id, data, children } = entry;
  const canGrow = levelsBelow(entry).length > 0;
  const canMove = data.level !== 'curriculum';
  return (
    <Menu
      trigger={<IconButton icon="more" label={t(S.moreFor, { name })} loading={isBusy} className="entry-more" data-control="more" />}
      label={t(S.moreFor, { name })}
      align="end"
      entries={[
        { label: t(S.edit), icon: 'edit', onSelect: () => void openForm('edit', entry) },
        canGrow && { label: t(S.addBelow), icon: 'plus', onSelect: () => void openForm('add', entry) },
        canGrow && { label: t(S.paste), icon: 'import', onSelect: () => void ask({ kind: 'paste', id }) },
        hasGames && { label: t(S.games), icon: 'activities', onSelect: () => void ask({ kind: 'games', id }) },
        canMove && { label: t(S.move), icon: 'branch', onSelect: () => void ask({ kind: 'move', id }) },
        data.sample && {
          label: t(S.adopt),
          hint: children.length > 0 ? t(S.adoptHint) : undefined,
          icon: 'check',
          onSelect: () => void run(adopting(entry), t(S.adopted, { name })),
        },
        'line',
        { label: t(K.delete), icon: 'trash', danger: true, onSelect: () => void remove(entry) },
      ]}
    />
  );
}
