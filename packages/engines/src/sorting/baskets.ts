// What a teacher can do with the baskets. Everything returns a new configuration.
import type { Attribute, Resource } from '@zero1/core';
import { BASKET_COLORS, basketsFrom, type Basket, type SortingConfig } from './logic.ts';

export const picturesIn = ({ items }: SortingConfig, basketId: string) => items.flatMap((item) => (item.basketId === basketId ? item.resourceId : []));

/** Puts pictures into a basket, whether they are new or come from another one. */
export function putInto(config: SortingConfig, basketId: string, ids: readonly string[]): SortingConfig {
  const others = config.items.filter(({ resourceId }) => !ids.includes(resourceId));
  return { ...config, items: [...others, ...ids.map((resourceId) => ({ resourceId, basketId }))] };
}

/** These pictures and no others are in the basket. */
export const fill = (config: SortingConfig, basketId: string, ids: readonly string[]): SortingConfig =>
  putInto({ ...config, items: config.items.filter((item) => item.basketId !== basketId) }, basketId, ids);

export const takeOut = (config: SortingConfig, id: string): SortingConfig => ({ ...config, items: config.items.filter(({ resourceId }) => resourceId !== id) });

export const change = (config: SortingConfig, basketId: string, changes: Partial<Basket>): SortingConfig => ({
  ...config,
  baskets: config.baskets.map((basket) => (basket.id === basketId ? { ...basket, ...changes } : basket)),
});

/** One more basket, in a colour that no other basket has. */
export function addBasket({ baskets, ...config }: SortingConfig): SortingConfig {
  const isFree = (key: 'id' | 'color') => (value: string) => !baskets.some((basket) => basket[key] === value);
  const id = Array.from({ length: baskets.length + 1 }, (_, i) => `basket-${i + 1}`).find(isFree('id'))!;
  const color = BASKET_COLORS.find(isFree('color')) ?? BASKET_COLORS[0];
  return { ...config, baskets: [...baskets, { id, label: {}, color, iconId: null }] };
}

/** The basket goes, and what was in it as well. */
export const removeBasket = (config: SortingConfig, basketId: string): SortingConfig => ({
  ...fill(config, basketId, []),
  baskets: config.baskets.filter(({ id }) => id !== basketId),
});

/** One basket for every value of a fact. Pictures without this fact, and those of the smallest groups, are left out. */
export const sortBy = (config: SortingConfig, attribute: Attribute, resources: Resource[]): SortingConfig => ({ ...config, ...basketsFrom(attribute, resources) });

/** Whether the baskets are just what `sortBy` makes of this fact. */
export function isSortedBy({ baskets, items }: SortingConfig, { id, values }: Attribute, resource: (id: string) => Resource | undefined): boolean {
  return items.length > 0 && baskets.every((basket) => values.some((value) => value.id === basket.id)) && items.every(({ resourceId, basketId }) => resource(resourceId)?.attributes[id] === basketId);
}
