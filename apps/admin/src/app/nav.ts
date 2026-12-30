import type { IconName } from '@zero1/art';
import type { ItemKind } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import { S } from './strings.ts';

export interface Place {
  path: string;
  label: Phrase;
  icon: IconName;
}

/** The sections of the portal, as the sidebar shows them. */
export const PLACES: readonly { heading: Phrase | null; places: readonly Place[] }[] = [
  { heading: null, places: [{ path: '/', label: S.overview, icon: 'chart' }] },
  {
    heading: S.content,
    places: [
      { path: '/library', label: S.library, icon: 'image' },
      { path: '/activities', label: S.activities, icon: 'activities' },
      { path: '/lessons', label: S.lessons, icon: 'lesson' },
      { path: '/packs', label: S.packs, icon: 'packs' },
      { path: '/collections', label: S.collections, icon: 'collection' },
    ],
  },
  {
    heading: S.structure,
    places: [
      { path: '/worlds', label: S.worlds, icon: 'worlds' },
      { path: '/categories', label: S.categories, icon: 'category' },
      { path: '/themes', label: S.themes, icon: 'palette' },
      { path: '/templates', label: S.templates, icon: 'template' },
      { path: '/curriculum', label: S.curriculum, icon: 'curriculum' },
      { path: '/rewards', label: S.rewards, icon: 'trophy' },
      { path: '/translations', label: S.translations, icon: 'translate' },
    ],
  },
  {
    heading: S.publishing,
    places: [
      { path: '/releases', label: S.releases, icon: 'publish' },
      { path: '/log', label: S.log, icon: 'history' },
    ],
  },
];

const at = (base: string) => (id: string) => `${base}/${encodeURIComponent(id)}`;
const EDITORS: Record<ItemKind, (id: string) => string> = {
  resource: at('/library'),
  activity: at('/activities'),
  sequence: at('/lessons'),
  mission: at('/stories'),
  pack: at('/packs'),
  collection: at('/collections'),
  world: at('/worlds'),
  theme: at('/themes'),
  reward: at('/rewards'),
  template: at('/templates'),
  category: at('/categories/category'),
  attribute: at('/categories/fact'),
  tag: () => '/categories?part=tags',
  skill: () => '/categories?part=skills',
  curriculum: (id) => `/curriculum?entry=${encodeURIComponent(id)}`,
  translation: (id) => `/translations?text=${encodeURIComponent(id)}`,
  difficulty: () => '/templates?part=levels',
};
/** Where an item is edited. */
export const editorPath = (kind: ItemKind, id: string): string => EDITORS[kind](id);
