import type { Idea } from '../engine.ts';
import { searchKey, type LocalizedText } from '../lang.ts';
import type { Library } from '../library.ts';
import { PICTURE_KINDS, type Catalog, type Resource, type Theme } from '../schema/index.ts';
import { tagNames } from '../tags.ts';
import type { TeacherRequest } from './request.ts';
import { FILLERS, NUMBERS, THEME_WORDS } from './vocabulary.ts';
import { digitsValue, tokenize, variants, wordSet } from './words.ts';

/** How much it says when a word is found in the name, the group, a fact, or only in the kind of fact. */
const WEIGHT = { name: 1, group: 0.8, fact: 0.6, topic: 0.2 };

/** Comparable forms of the words of a resource, with the best weight of each. */
type WordIndex = Map<string, number>;

function wordsOf(texts: readonly (string | undefined)[]): string[] {
  return texts.flatMap((text) => tokenize(text ?? '')).map(({ key }) => key).filter((key) => !Object.values(FILLERS).some((set) => set.has(key)));
}

function add(index: WordIndex, forms: readonly string[], weight: number): void {
  for (const form of forms) index.set(form, Math.max(weight, index.get(form) ?? 0));
}

/** Finds the word forms of a group, fact or tag. `id` speaks for those that the catalogue does not describe. */
type SharedForms = (key: string, id: string) => readonly string[];

/** Thousands of pictures share the same groups, facts and tags, so their words are only read once. */
function sharedForms(catalog: Catalog): SharedForms {
  const forms = new Map<string, string[]>();
  const read = (key: string, id: string, name: LocalizedText = {}) => {
    const found = wordsOf([id, ...Object.values(name)]).flatMap(variants);
    forms.set(key, found);
    return found;
  };
  for (const category of catalog.categories) {
    read(`category:${category.id}`, category.id, category.name);
    for (const group of category.subcategories) read(`group:${group.id}`, group.id, group.name);
  }
  for (const attribute of catalog.attributes) {
    read(`attribute:${attribute.id}`, attribute.id, attribute.name);
    for (const value of attribute.values) read(`value:${attribute.id}:${value.id}`, value.id, value.name);
  }
  const nameOfTag = tagNames(catalog);
  return (key, id) => forms.get(key) ?? read(key, id, key.startsWith('tag:') ? nameOfTag(id) : undefined);
}

function indexOf(resource: Resource, formsFor: SharedForms): WordIndex {
  const index: WordIndex = new Map();
  for (const name of [...Object.values(resource.name), ...Object.values(resource.plural ?? {})]) {
    const words = wordsOf([name]);
    // "Fire" says only half of "fire truck".
    add(index, words.flatMap(variants), WEIGHT.name / Math.max(1, words.length));
  }
  add(index, formsFor(`category:${resource.category}`, resource.category), WEIGHT.group);
  add(index, formsFor(`kind:${resource.kind}`, resource.kind), WEIGHT.group);
  if (resource.subcategory) add(index, formsFor(`group:${resource.subcategory}`, resource.subcategory), WEIGHT.group);
  for (const tag of resource.tags) add(index, formsFor(`tag:${tag}`, tag), WEIGHT.fact);
  for (const [attribute, value] of Object.entries(resource.attributes)) {
    add(index, formsFor(`value:${attribute}:${value}`, value), WEIGHT.fact);
    add(index, formsFor(`attribute:${attribute}`, attribute), WEIGHT.topic);
  }
  return index;
}

/** The number that a number card shows, as far as its facts, its id or its name tell. */
function numberOf(resource: Resource): number | null {
  const digits = /\d+$/.exec(resource.id)?.[0] ?? '';
  return digitsValue(resource.attributes.value ?? '') ?? digitsValue(digits) ?? NUMBERS.get(searchKey(resource.name.en ?? '')) ?? null;
}

function candidates({ age, range }: Pick<TeacherRequest, 'age' | 'range'>, library: Content): Resource[] {
  return library.resources().filter((resource) => {
    if (resource.status !== 'published' || !PICTURE_KINDS.includes(resource.kind)) return false;
    if (age && (resource.ageRange[1] < age[0] || resource.ageRange[0] > age[1])) return false;
    const value = range && resource.kind === 'number' ? numberOf(resource) : null;
    return !range || value === null || (value >= range[0] && value <= range[1]);
  });
}

type Content = Pick<Library, 'resources' | 'catalog'>;

/** For every topic word, the resources it describes and how well. */
function find(request: Pick<TeacherRequest, 'topicWords' | 'age' | 'range'>, library: Content): Map<string, Map<Resource, number>> {
  const formsFor = sharedForms(library.catalog);
  const indexed = candidates(request, library).map((resource) => ({ resource, index: indexOf(resource, formsFor) }));
  return new Map(
    request.topicWords.map((word) => {
      const forms = variants(searchKey(word));
      const found = indexed.map(({ resource, index }) => [resource, Math.max(0, ...forms.map((form) => index.get(form) ?? 0))] as const);
      // "Numbers" are number cards, not everything that has a "number of legs". The kind of fact only counts when nothing else fits.
      const isNamed = found.some(([, weight]) => weight > WEIGHT.topic);
      return [word, new Map(found.filter(([, weight]) => weight > (isNamed ? WEIGHT.topic : 0)))];
    }),
  );
}

/**
 * Pictures that fit a request, best first. Every topic word brings the pictures
 * that also fit the most other words: "farm animals" are cows and hens, not
 * tractors and tigers, while "fruits and animals" brings both groups.
 */
export function matchResources(request: Pick<TeacherRequest, 'topicWords' | 'age' | 'range'>, library: Content): Resource[] {
  const found = [...find(request, library).values()];
  const fit = new Map<Resource, { words: number; weight: number }>();
  for (const matches of found) {
    for (const [resource, weight] of matches) {
      const before = fit.get(resource) ?? { words: 0, weight: 0 };
      fit.set(resource, { words: before.words + 1, weight: before.weight + weight });
    }
  }
  const chosen = new Set<Resource>();
  for (const matches of found) {
    const most = Math.max(...[...matches.keys()].map((resource) => fit.get(resource)!.words));
    for (const resource of matches.keys()) if (fit.get(resource)!.words === most) chosen.add(resource);
  }
  const order = new Map(library.resources().map((resource, index) => [resource, index]));
  return [...chosen].sort((a, b) => fit.get(b)!.weight - fit.get(a)!.weight || order.get(a)! - order.get(b)!);
}

/** Topic words for which there is no picture, so the interface can say so instead of leaving them out silently. */
export function unknownTopicWords(request: Pick<TeacherRequest, 'topicWords' | 'age' | 'range'>, library: Content): string[] {
  return [...find(request, library)].filter(([, matches]) => matches.size === 0).map(([word]) => word);
}

/** The theme of the catalogue that the sentence asks for. */
export function themeForRequest({ themeHint }: Pick<TeacherRequest, 'themeHint'>, catalog: Pick<Catalog, 'themes'>): Theme | null {
  if (!themeHint) return null;
  const wanted = wordSet(THEME_WORDS[themeHint]);
  const names = (theme: Theme) => wordsOf([theme.id, ...Object.values(theme.name)]).flatMap(variants);
  return catalog.themes.find((theme) => theme.enabled && names(theme).some((word) => wanted.has(word))) ?? null;
}

/** As many ideas as the teacher asked for: the games that were named first, then the best of the others. */
export function ideasForRequest(ideas: readonly Idea[], { count, engineHints }: Pick<TeacherRequest, 'count' | 'engineHints'>, usual = 3): Idea[] {
  const named = ideas.filter((idea) => engineHints.includes(idea.engineId));
  const others = ideas.filter((idea) => !engineHints.includes(idea.engineId));
  return [...named, ...others].slice(0, count ?? usual);
}
