import type { CSSProperties, ReactNode } from 'react';
import type { AdminItem } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { editorPath } from '../app/nav.ts';
import { nameOf } from '../app/workspace.ts';
import { StatusBadge } from './StatusBadge.tsx';

export interface ItemCardProps {
  item: AdminItem;
  /** What it looks like: one picture, or a few. */
  look?: ReactNode;
  /** Colour behind the look. */
  color?: string;
  /** A quiet second line. */
  detail?: ReactNode;
}

/** An item in a list. The whole card opens it. */
export function ItemCard({ item, look, color, detail }: ItemCardProps) {
  const t = useT();
  return (
    <a className="item-card" href={`#${editorPath(item.kind, item.id)}`} style={{ '--card-color': color } as CSSProperties}>
      {look !== undefined && <span className="item-card-look">{look}</span>}
      <span className="item-card-text">
        <strong>{t(nameOf(item.kind, item.data)) || item.id}</strong>
        {detail && <span>{detail}</span>}
      </span>
      {item.status !== 'published' && <StatusBadge status={item.status} />}
    </a>
  );
}
