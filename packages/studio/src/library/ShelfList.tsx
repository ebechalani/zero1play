import type { CSSProperties } from 'react';
import { Icon, type IconName } from '@zero1/art';
import type { LocalizedText } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { ShelfId, Shelf, Shelves } from './find.ts';
import { S } from './strings.ts';

export interface ShelfListProps {
  shelves: Shelves;
  /** Marked as the one in view. */
  current?: ShelfId;
  onOpen(id: ShelfId): void;
  /** `rows`: a narrow column of lines. `cards`: a wall of small cards with covers. */
  look: 'rows' | 'cards';
}

const OWN_SHELVES: { id: ShelfId; name: LocalizedText; icon: IconName }[] = [
  { id: 'all', name: S.all, icon: 'grid' },
  { id: 'favorites', name: S.favorites, icon: 'heart' },
  { id: 'recent', name: S.recent, icon: 'history' },
];

/** The ways into the library. */
export function ShelfList({ shelves, current, onOpen, look }: ShelfListProps) {
  const { t, n } = useLocale();
  const entry = ({ id, name, color, cover, count }: Shelf) => (
    <li key={id}>
      <button type="button" className="lib-shelf" aria-current={id === current || undefined} style={{ '--shelf': color } as CSSProperties} onClick={() => onOpen(id)}>
        <span className="lib-shelf-cover">{cover ? <Picture resource={cover} still alt="" /> : <Icon name="collection" />}</span>
        <span className="lib-shelf-name">{t(name)}</span>
        <small>{n(count)}</small>
      </button>
    </li>
  );
  return (
    <nav className="lib-shelves" data-look={look} aria-label={t(S.shelves)}>
      <ul>
        {OWN_SHELVES.map(({ id, name, icon }) => (
          <li key={id}>
            <button type="button" className="lib-shelf" aria-current={id === current || undefined} onClick={() => onOpen(id)}>
              <span className="lib-shelf-cover">
                <Icon name={icon} />
              </span>
              <span className="lib-shelf-name">{t(name)}</span>
            </button>
          </li>
        ))}
      </ul>
      {shelves.own.length > 0 && (
        <>
          <h3>{t(S.own)}</h3>
          <ul>{shelves.own.map(entry)}</ul>
        </>
      )}
      {shelves.sets.length > 0 && look === 'cards' && (
        <>
          <h3>{t(S.sets)}</h3>
          <ul>{shelves.sets.map(entry)}</ul>
        </>
      )}
      {shelves.categories.length > 0 && <ul data-main>{shelves.categories.map(entry)}</ul>}
      {shelves.sets.length > 0 && look === 'rows' && (
        <>
          <h3>{t(S.sets)}</h3>
          <ul>{shelves.sets.map(entry)}</ul>
        </>
      )}
    </nav>
  );
}
