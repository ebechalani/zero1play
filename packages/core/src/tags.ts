import { searchKey, type LocalizedText } from './lang.ts';
import type { Catalog } from './schema/index.ts';

/**
 * What a tag is called in every language. A picture may carry it in any of them:
 * "weather", "météo" and "طقس" are the same tag. Words that nobody has translated stay as they are.
 */
export function tagNames({ tags }: Pick<Catalog, 'tags'>): (tag: string) => LocalizedText {
  const names = new Map<string, LocalizedText>();
  for (const { name } of tags) {
    for (const word of Object.values(name)) if (!names.has(searchKey(word))) names.set(searchKey(word), name);
  }
  return (tag) => names.get(searchKey(tag)) ?? { en: tag };
}
