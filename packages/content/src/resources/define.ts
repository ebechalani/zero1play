// How the words and facts of the library are written down, and how an entry becomes a
// resource. One entry per picture; what a whole group shares is said once.
import { zResource, type AgeRange, type Difficulty, type FileRef, type Resource, type ResourceKind, type WorldId } from '@zero1/core';
import type { Attributes } from '../ids.ts';
import { text, type Text } from '../text.ts';

interface Shared {
  kind: ResourceKind;
  category: string;
  subcategory?: string;
  tags?: string[];
  attributes?: Attributes;
  ages?: AgeRange;
  worlds?: WorldId[];
}

export interface Entry extends Partial<Shared> {
  /**
   * English, French, Arabic. Singular and plural are separated by a slash:
   * `['apple/apples', 'pomme/pommes', 'تُفَّاحَة/تُفَّاحَات']`. Leave the plural out for
   * things that are not counted, such as rain.
   */
  words: [en: string, fr: string, ar: string];
  /** Only where the name does not say what the picture shows. */
  alt?: Text;
  /** One short, true and surprising sentence. */
  fact?: Text;
  difficulty?: Difficulty;
  /** Pictures that go well together, such as a cow and milk. */
  related?: string[];
  rig?: 'zero' | 'one';
  backdrop?: { ground?: number; dark?: boolean; sky?: string };
}

export interface ResourceSeed extends Omit<Entry, 'words' | keyof Shared>, Required<Omit<Shared, 'subcategory'>> {
  id: string;
  name: Text;
  plural?: Text;
  subcategory?: string;
}

/** Everything of one group. The compiler asks for exactly the ids of that group. */
export function group<const Ids extends readonly string[]>(shared: Shared, entries: Record<Ids[number], Entry>): ResourceSeed[] {
  return Object.entries<Entry>(entries).map(([id, { words, tags, attributes, ...entry }]) => {
    const [singular, plural] = [0, 1].map((form) => words.map((word) => word.split('/')[form]?.trim() ?? ''));
    return {
      ages: [3, 12] as AgeRange,
      worlds: [],
      ...shared,
      ...entry,
      id,
      name: text(singular[0], singular[1], singular[2]),
      ...(plural.every(Boolean) ? { plural: text(plural[0], plural[1], plural[2]) } : {}),
      tags: [...new Set([...(shared.tags ?? []), ...(tags ?? [])])],
      attributes: { ...shared.attributes, ...attributes },
    };
  });
}

/** Characters with a built-in puppet need no file. */
export const pictureName = (seed: ResourceSeed) => (seed.rig ? null : `${seed.kind === 'background' ? 'backgrounds' : 'objects'}/${seed.id}`);

export function toResource(seed: ResourceSeed, files: ReadonlyMap<string, FileRef>, now: string): Resource {
  const { ages, ...rest } = seed;
  const picture = pictureName(seed);
  const image = picture ? files.get(picture) : null;
  if (image === undefined) throw new Error(`The picture "${picture}" is missing. Run "npm run art".`);
  // Sounds that things make are called like the thing, with a number when there are several.
  const sounds = [...files].filter(([name]) => new RegExp(`^sounds/${seed.id}(-\\d)?$`).test(name)).map(([, file]) => file);
  return zResource.parse({ ...rest, version: 1, ageRange: ages, image, sounds, createdAt: now, updatedAt: now });
}
