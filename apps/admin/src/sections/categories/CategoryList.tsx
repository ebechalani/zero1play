import { useMemo, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { SortableList } from '@zero1/studio';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { P } from './strings.ts';
import { useOrder } from './useOrder.ts';

/** The shelves of the library in their order. */
export function CategoryList() {
  const { t, tn } = useLocale();
  const library = useLibrary();
  const items = useItems('category');
  const resources = useItems('resource');
  const sorted = useMemo(() => [...items].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)), [items]);
  const { ordered, move } = useOrder(sorted);
  const counts = useMemo(() => {
    const all = new Map<string, number>();
    for (const { data } of resources) all.set(data.category, (all.get(data.category) ?? 0) + 1);
    return all;
  }, [resources]);
  return (
    <SortableList items={ordered} keyOf={({ id }) => id} nameOf={({ id, data }) => t(data.name) || id} onMove={move} className="shelves">
      {({ id, data, status }, _, handle) => {
        const cover = data.coverId ? library.resource(data.coverId) : undefined;
        return (
          <div className="shelf-row">
            {handle}
            <a href={`#${editorPath('category', id)}`}>
              <span className="shelf-look" style={{ '--color': data.color } as CSSProperties}>
                {cover ? <Picture resource={cover} still alt="" /> : <Icon name="category" />}
              </span>
              <span className="shelf-text">
                <strong>{t(data.name) || id}</strong>
                {data.subcategories.length > 0 && <small>{data.subcategories.map((part) => t(part.name)).join(' · ')}</small>}
              </span>
              <span className="shelf-count">{tn(P.things, counts.get(id) ?? 0)}</span>
            </a>
            {status !== 'published' && <StatusBadge status={status} />}
          </div>
        );
      }}
    </SortableList>
  );
}
