import { hasText, LANG_INFO, LANGS, type LocalizedText } from '../lang.ts';
import type { EngineLogic } from '../engine.ts';
import type { Catalog, Resource, Template } from '../schema/index.ts';
import { COLON, COPY, overlay } from './texts.ts';

/** "Apple, Cow and Ball" in every language in which all the names exist. */
function joinNames(names: readonly LocalizedText[]): LocalizedText {
  const out: LocalizedText = {};
  for (const lang of LANGS) {
    if (names.length === 0 || !names.every((name) => hasText(name, lang))) continue;
    out[lang] = new Intl.ListFormat(LANG_INFO[lang].speech[0], { type: 'conjunction' }).format(names.map((name) => name[lang]!.trim()));
  }
  return out;
}

/**
 * What a set of pictures is about: "Farm animals" when they share a group, their
 * names when there are only a few, and nothing when they have little in common.
 */
export function subjectOf(resources: readonly Resource[], catalog: Pick<Catalog, 'categories'>): LocalizedText {
  if (resources.length === 1) return overlay(resources[0].name, resources[0].plural);
  const categories = [...new Set(resources.map((resource) => resource.category))].map((id) => catalog.categories.find((one) => one.id === id));
  if (categories.length === 1 && categories[0]) {
    const [first] = resources;
    const shared = resources.every((resource) => resource.subcategory === first.subcategory);
    const group = shared && categories[0].subcategories.find((one) => one.id === first.subcategory);
    return (group || categories[0]).name;
  }
  if (resources.length <= 3) return joinNames(resources.map((resource) => resource.name));
  return categories.length <= 3 ? joinNames(categories.map((category) => category?.name ?? {})) : {};
}

/** "Memory: Farm animals". Languages without a subject keep the name alone. */
export function titleWith(name: LocalizedText, subject: LocalizedText): LocalizedText {
  const out: LocalizedText = {};
  for (const lang of LANGS) {
    if (!hasText(name, lang)) continue;
    out[lang] = hasText(subject, lang) ? `${name[lang]}${COLON[lang]}${subject[lang]}` : name[lang];
  }
  return out;
}

/** The title an activity gets until somebody writes a better one: "Memory cards: Farm animals". */
export function suggestTitle(engine: Pick<EngineLogic, 'name'>, template: Pick<Template, 'name'> | null | undefined, pictures: readonly Resource[], catalog: Pick<Catalog, 'categories'>): LocalizedText {
  // Templates may have been named in one language only. The name of the engine fills the others.
  return titleWith(overlay(engine.name, template?.name), subjectOf(pictures, catalog));
}

/** "Farm" becomes "Farm (copy)", and then "Farm (copy 2)" instead of a growing tail. */
export function copyTitle(title: LocalizedText): LocalizedText {
  const out: LocalizedText = {};
  for (const lang of LANGS) {
    const text = title[lang];
    if (!text?.trim()) continue;
    const copied = new RegExp(`^(.*) \\(${COPY[lang]}(?: (\\d+))?\\)$`, 's').exec(text);
    out[lang] = copied ? `${copied[1]} (${COPY[lang]} ${Number(copied[2] ?? 1) + 1})` : `${text} (${COPY[lang]})`;
  }
  return out;
}
