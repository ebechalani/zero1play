// Where animals live. For pictures of the library this comes from the facts they carry.
import type { Resource } from '@zero1/core';

export const HABITATS = ['forest', 'savanna', 'jungle', 'desert', 'sea', 'arctic', 'antarctica'] as const;
export const CONTINENTS = ['europe', 'africa', 'asia', 'north-america', 'south-america', 'oceania', 'antarctica'] as const;
export type By = 'habitat' | 'continent';

const TAGS: Record<string, string> = {
  Europe: 'europe', Africa: 'africa', Asia: 'asia', 'North America': 'north-america', 'South America': 'south-america', Oceania: 'oceania', Australia: 'oceania', Antarctica: 'antarctica',
};
/** The library names one continent for them, but wild ones also live elsewhere, and nobody who knows that should be told otherwise. */
const ALSO: Record<string, string[]> = {
  lion: ['asia'], elephant: ['asia'], crocodile: ['asia', 'oceania', 'north-america', 'south-america'], penguin: ['south-america', 'africa', 'oceania'],
};

/** The same for habitats: tigers hunt in the snowy forests of the north, and elephants also live among the trees of the jungle. */
const ALSO_IN: Record<string, string[]> = { tiger: ['forest'], elephant: ['jungle'] };

/** Animals that this game brings along, because without them some continents would stay empty. They are drawn in `guests.tsx`. */
export const GUESTS: Record<string, Record<By, string[]>> = {
  // On the map the savanna is in Africa, where nobody ever met a kangaroo.
  'polar-bear': { habitat: ['arctic'], continent: [] },
  panda: { habitat: ['forest'], continent: ['asia'] },
  toucan: { habitat: ['jungle'], continent: ['south-america', 'north-america'] },
  kangaroo: { habitat: [], continent: ['oceania'] },
  llama: { habitat: [], continent: ['south-america'] },
  bison: { habitat: [], continent: ['north-america', 'europe'] },
};

export function homesOf({ id, attributes, tags }: Pick<Resource, 'id' | 'attributes' | 'tags'>, by: By): string[] {
  if (by === 'continent') {
    const known = tags.flatMap((tag) => TAGS[tag] ?? []);
    return known.length === 0 ? [] : [...new Set([...known, ...(ALSO[id] ?? [])])];
  }
  const { habitat } = attributes;
  if (habitat === 'polar') {
    const poles = [...(tags.includes('Arctic') ? ['arctic'] : []), ...(tags.includes('Antarctica') ? ['antarctica'] : [])];
    return poles.length > 0 ? poles : ['arctic', 'antarctica'];
  }
  return (HABITATS as readonly string[]).includes(String(habitat)) ? [...new Set([String(habitat), ...(ALSO_IN[id] ?? [])])] : [];
}
