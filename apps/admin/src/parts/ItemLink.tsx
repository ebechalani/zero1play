import type { AdminItem, ItemKind } from '@zero1/core';
import { Icon, type IconName } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { editorPath } from '../app/nav.ts';
import { nameOf } from '../app/workspace.ts';
import { KINDS } from './strings.ts';

export const KIND_ICONS: Record<ItemKind, IconName> = {
  resource: 'image', activity: 'activities', sequence: 'lesson', mission: 'character', pack: 'packs', world: 'worlds', category: 'category', attribute: 'attribute', tag: 'tag',
  skill: 'score', theme: 'palette', template: 'template', curriculum: 'curriculum', reward: 'trophy', collection: 'collection', translation: 'translate', difficulty: 'sliders',
};

/** A link to where an item is edited, with its sign, its name and its kind. */
export function ItemLink({ item }: { item: Pick<AdminItem, 'kind' | 'id' | 'data'> }) {
  const t = useT();
  return (
    <a className="item-link" href={`#${editorPath(item.kind, item.id)}`}>
      <Icon name={KIND_ICONS[item.kind]} />
      <span>
        <strong>{t(nameOf(item.kind, item.data)) || item.id}</strong>
        <small>{t(KINDS[item.kind])}</small>
      </span>
    </a>
  );
}
