import type { ReactNode } from 'react';
import type { AdminItem, ItemKind } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { editorPath } from '../../app/nav.ts';
import { nameOf } from '../../app/workspace.ts';
import { KINDS } from '../../parts/strings.ts';
import { useLastVersion, type DeletedItem } from './deleted.ts';
import { ItemLook } from './ItemLook.tsx';
import './items.css';
import { Line, type LineParts } from './Line.tsx';

interface Shown {
  kind: ItemKind;
  id: string;
  /** Undefined when it was deleted. */
  item?: AdminItem;
  was?: DeletedItem;
}

/** How something looks, what it is called and where its page is. What was deleted leads to where it can be brought back. */
export function useShown({ kind, id, item, was }: Shown): { look: AdminItem | undefined; name: string; href: string } {
  const t = useT();
  const last = useLastVersion(item ? undefined : was);
  const look = item ?? last;
  const name = kind === 'difficulty' ? t(KINDS[kind]) : look ? t(nameOf(kind, look.data)) : was?.name;
  return { look, name: name || id, href: item ? `#${editorPath(kind, id)}` : '#/log?part=deleted' };
}

/** One item in a list: how it looks, its name, and what there is to say about it. */
export function ItemRow({ detail, children, ...shown }: Shown & { detail: LineParts; children?: ReactNode }) {
  const { look, name, href } = useShown(shown);
  return (
    <a className="item-row" href={href}>
      <ItemLook kind={shown.kind} item={look} />
      <span className="item-row-text">
        <strong>
          <bdi>{name}</bdi>
        </strong>
        <small>
          <Line parts={detail} />
        </small>
      </span>
      {children}
    </a>
  );
}
