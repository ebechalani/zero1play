import { useMemo } from 'react';
import type { Catalog, Resource } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { NO_CATEGORY, usualKind } from './find.ts';

/** `animals`, or `animals/farm` for a part of it. */
export const placeOf = ({ category, subcategory }: Pick<Resource, 'category' | 'subcategory'>) => (subcategory ? `${category}/${subcategory}` : category);

/** Every category and, a little further in, its parts. */
export function useCategoryOptions(catalog: Catalog): { value: string; label: string }[] {
  const { t } = useLocale();
  return useMemo(
    () => catalog.categories.flatMap(({ id, name, subcategories }) => [{ value: id, label: t(name) }, ...subcategories.map((part) => ({ value: `${id}/${part.id}`, label: `\u2003${t(part.name)}` }))]),
    [catalog.categories, t],
  );
}

/** What the category of a thing is called, or null when it lies in none. */
export function useCategoryName(): (resource: Resource) => string | null {
  const { t } = useLocale();
  const { categories } = useLibrary().catalog;
  return useMemo(() => {
    const names = new Map(categories.flatMap(({ id, name, subcategories }) => [[id, t(name)] as const, ...subcategories.map((part) => [`${id}/${part.id}`, t(part.name)] as const)]));
    return (resource) => names.get(placeOf(resource)) ?? names.get(resource.category) ?? null;
  }, [categories, t]);
}

/**
 * Puts a thing on another shelf. Its kind goes along as long as it was the usual one there:
 * a new picture that is moved to "Animals" becomes an animal, a plush cow stays a thing.
 */
export function moveTo(data: Resource, place: string, resources: readonly Resource[]): Resource {
  const [category = NO_CATEGORY, subcategory = null] = place.split('/');
  if (category === data.category) return { ...data, subcategory };
  const others = resources.filter(({ id }) => id !== data.id);
  const kind = data.kind === usualKind(others, data.category) ? usualKind(others, category) : data.kind;
  return { ...data, category, subcategory, kind };
}
