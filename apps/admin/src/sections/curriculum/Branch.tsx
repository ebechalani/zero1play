import { memo, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { hasText, LANG_INFO, LANGS } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { SortableList } from '@zero1/studio';
import { Badge, IconButton } from '@zero1/ui';
import { S as UI } from '@zero1/ui/strings.ts';
import { useItem } from '../../app/context.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { P as W } from '../worlds/strings.ts';
import { AddEntry } from './AddEntry.tsx';
import { EntryForm } from './EntryForm.tsx';
import { EntryMenu } from './EntryMenu.tsx';
import { LEVELS, S } from './strings.ts';
import { levelsBelow, wayTo, type Entry } from './tree.ts';
import { useEntryOrder } from './useEntryOrder.ts';
import { useNameOf } from './useNameOf.ts';
import { ask, openForm, turn, useIsOpen, useShown, useView } from './view.ts';

/** Entries that stand next to each other. In a search only those that fit, those that lead to them, and what is below them. */
export const Branches = memo(function Branches({ entries }: { entries: readonly Entry[] }) {
  const { found } = useShown();
  const nameOf = useNameOf();
  const { ordered, move } = useEntryOrder(entries);
  const isShown = (entry: Entry) => !found || found.way.has(entry.id) || [entry, ...wayTo(entry)].some(({ id }) => found.fitting.has(id));
  const canMove = !found && entries.length > 1;
  return (
    <SortableList items={ordered.filter(isShown)} keyOf={({ id }) => id} nameOf={nameOf} onMove={move} className="branches">
      {(entry, _, handle) => <Branch entry={entry} handle={canMove && handle} />}
    </SortableList>
  );
});

/** An entry with everything below it. */
function Branch({ entry, handle }: { entry: Entry; handle: ReactNode }) {
  const isOpen = useIsOpen(entry);
  const form = useView(({ form }) => (form?.id === entry.id ? form.kind : null));
  return (
    <div className="branch">
      {form === 'edit' ? <EntryForm entry={entry} /> : <Row entry={entry} handle={handle} isOpen={isOpen} />}
      {((isOpen && entry.children.length > 0) || form === 'add') && (
        <div className="branch-below">
          {isOpen && entry.children.length > 0 && <Branches entries={entry.children} />}
          {form === 'add' && <AddEntry parent={entry} />}
        </div>
      )}
    </div>
  );
}

function Row({ entry, handle, isOpen }: { entry: Entry; handle: ReactNode; isOpen: boolean }) {
  const { t, tn } = useLocale();
  const { found, games } = useShown();
  // The names are never behind, not even where the tree is.
  const item = useItem('curriculum', entry.id) ?? entry.item;
  const data = item?.data ?? entry.data;
  const { id, parent, children } = entry;
  const name = useNameOf()({ ...entry, data });
  const count = games.get(id)?.length ?? 0;
  const missing = LANGS.filter((lang) => !hasText(data.title, lang));
  const isSample = parent?.data.sample ?? false;
  const level = t(LEVELS[data.level]);
  const linked = count > 0 ? tn(W.games, count) : t(S.noGame);
  const text = (
    <span className="entry-text">
      <span>
        <bdi>{name}</bdi>
        {data.sample !== isSample && <Badge tone={data.sample ? 'yellow' : 'leaf'}>{t(data.sample ? S.sample : S.noSample)}</Badge>}
        {item && item.status !== 'published' && <StatusBadge status={item.status} />}
        {missing.map((lang) => (
          <span key={lang} className="z1-lang">
            <span className="z1-lang-mark" />
            <span aria-hidden data-lang={lang}>
              {LANG_INFO[lang].shortName}
            </span>
            <span className="sr-only">{t(UI.languageMissing, { language: LANG_INFO[lang].nativeName })}</span>
          </span>
        ))}
      </span>
      {t(data.notes) && (
        <small>
          <bdi>{t(data.notes)}</bdi>
        </small>
      )}
      <small className="entry-facts">
        {level} · {linked}
      </small>
    </span>
  );
  return (
    <div className="entry" data-entry={id} data-way={(found && !found.fitting.has(id)) || undefined}>
      {handle}
      {children.length > 0 ? (
        <button type="button" className="entry-title" data-control="title" aria-expanded={isOpen} onClick={() => turn([entry], !isOpen, found)}>
          <Icon name="chevron-down" />
          {text}
        </button>
      ) : (
        // The arrow keys come by here, too.
        <div className="entry-title" data-control="title" tabIndex={-1}>
          {text}
        </div>
      )}
      <span className="entry-level">{level}</span>
      {count > 0 ? (
        <button type="button" className="entry-games" data-control="games" onClick={() => void ask({ kind: 'games', id })}>
          {linked}
        </button>
      ) : (
        <span className="entry-games">{linked}</span>
      )}
      <span className="entry-tools">
        {levelsBelow(entry).length > 0 && <IconButton icon="plus" size="sm" label={t(S.addBelowOne, { name })} data-control="add" onClick={() => void openForm('add', entry)} />}
        <IconButton icon="edit" size="sm" label={t(S.editOne, { name })} data-control="edit" onClick={() => void openForm('edit', entry)} />
      </span>
      <EntryMenu entry={entry} name={name} hasGames={count > 0} />
    </div>
  );
}
