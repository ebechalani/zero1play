// Changing an activity. Pure functions, so that every change can be tested and undone.
import {
  createActivity,
  hasText,
  LANGS,
  PICTURE_KINDS,
  readConfig,
  sharedAges,
  slotsIn,
  suggestTitle,
  type Activity,
  type ConfigIssue,
  type EngineLogic,
  type EngineRegistry,
  type Lang,
  type Library,
  type LocalizedText,
  type Resource,
  type SlotSpec,
  type Template,
} from '@zero1/core';

type Content = Pick<Library, 'resource' | 'catalog'>;

/** An activity together with the engine that understands its content. */
export interface Draft {
  activity: Activity;
  engine: EngineLogic;
  /** Complete and up to date. */
  config: any;
}

export type OpenedDraft = { draft: Draft; issue?: undefined } | { draft?: undefined; issue: ConfigIssue };

export function openDraft(activity: Activity, engines: EngineRegistry): OpenedDraft {
  const read = readConfig(activity, engines);
  return read.ok ? { draft: { activity, engine: read.engine, config: read.config } } : { issue: read.issue };
}

/** The activity with other content. */
export const withContent = ({ activity, engine }: Draft, config: unknown): Activity => ({
  ...activity,
  engine: { id: engine.id, version: engine.version },
  config: config as Record<string, unknown>,
});

export const slotOf = (engine: EngineLogic, slotId: string): SlotSpec<any> | undefined => engine.slots.find(({ id }) => id === slotId);

/** Every picture of the game, in the order of its slots. */
export function picturesOf({ engine, config }: Draft, library: Content): Resource[] {
  const inSlots = engine.slots.flatMap((slot) => slot.get(config));
  return [...new Set([...inSlots, ...engine.resourceIds(config)])].flatMap((id) => library.resource(id) ?? []);
}

/** What the title and the ages would be if nobody had chosen them. */
function suggestions(draft: Draft, library: Content) {
  const pictures = picturesOf(draft, library);
  const template = library.catalog.templates.find(({ id }) => id === draft.activity.templateId);
  return {
    title: suggestTitle(draft.engine, template, pictures, library.catalog),
    ages: sharedAges(pictures.map(({ ageRange }) => ageRange)),
  };
}

/**
 * Other pictures make another title: "Memory cards: Farm animals" becomes "Memory cards: Fruit".
 * Only as long as the title is the suggested one. What somebody wrote stays.
 */
function follow(before: Draft, after: Draft, library: Content): Activity {
  const [was, is] = [suggestions(before, library), suggestions(after, library)];
  const title: LocalizedText = { ...after.activity.title };
  for (const lang of LANGS) {
    if ((title[lang] ?? '').trim() !== (was.title[lang] ?? '')) continue;
    if (is.title[lang]) title[lang] = is.title[lang];
    else delete title[lang];
  }
  const ageRange = is.ages && String(after.activity.ageRange) === String(was.ages) ? is.ages : after.activity.ageRange;
  return { ...after.activity, title, ageRange };
}

/** Puts these pictures into a slot, in this order. */
export function withPictures(draft: Draft, slot: SlotSpec<any>, ids: readonly string[], library: Content): Activity {
  const config = slot.set(draft.config, [...new Set(ids)].slice(0, slot.max), (id) => library.resource(id));
  return follow(draft, { ...draft, activity: withContent(draft, config), config }, library);
}

/** Puts entries at a place of a list. Those that are in it already move there. */
export function placeAt(list: readonly string[], ids: readonly string[], index: number): string[] {
  const others = (part: readonly string[]) => part.filter((id) => !ids.includes(id));
  return [...others(list.slice(0, index)), ...ids, ...others(list.slice(index))];
}

/** Where a picture belongs: in the slot that is being filled when it fits there, otherwise in the first one with room. */
export function slotFor({ engine, config }: Draft, resource: Resource, preferred?: string): SlotSpec<any> | null {
  const fitting = slotsIn(engine, config).filter((slot) => slot.kinds.includes(resource.kind));
  const wanted = fitting.find(({ id }) => id === preferred);
  // A place for a single picture simply takes the new one.
  if (wanted && (wanted.max === 1 || wanted.get(config).length < wanted.max)) return wanted;
  return fitting.find((slot) => slot.get(config).length < slot.max) ?? null;
}

/** Another game with the same pictures, in the same scene and for the same children. */
export function inAnotherGame(
  draft: Draft,
  template: Template,
  { engines, library, lang, id, now }: { engines: EngineRegistry; library: Content; lang: Lang; id: string; now: string },
): Activity | null {
  const engine = engines[template.engineId];
  if (!engine) return null;
  const { scene, difficulty, adaptive, worldId, order, status, origin, objectiveIds } = draft.activity;
  const resources = picturesOf(draft, library).filter(({ kind }) => PICTURE_KINDS.includes(kind));
  const activity = createActivity({ engine, template, resources, catalog: library.catalog, lang, id, now });
  return { ...activity, scene, difficulty, adaptive, worldId, order, status, origin, objectiveIds };
}

/** The pictures without a name in a language in which the game is offered. */
export function unnamed(draft: Draft, library: Content): { resourceId: string; langs: Lang[] }[] {
  return picturesOf(draft, library)
    .map((resource) => ({ resourceId: resource.id, langs: draft.activity.languages.filter((lang) => !hasText(resource.name, lang)) }))
    .filter(({ langs }) => langs.length > 0);
}

/** One sentence per line, for a list of texts in several languages. */
export const linesOf = (texts: readonly LocalizedText[], lang: Lang): string => {
  const lines = texts.map((text) => text[lang] ?? '');
  while (lines.at(-1) === '') lines.pop();
  return lines.join('\n');
};

/** Changes one language of a list of texts. A text disappears when no language has anything left to say. */
export function withLines(texts: readonly LocalizedText[], lang: Lang, lines: string, most = 10): LocalizedText[] {
  const wanted = lines.split('\n').slice(0, most);
  const next = Array.from({ length: Math.max(texts.length, wanted.length) }, (_, index): LocalizedText => {
    const { [lang]: _old, ...others } = texts[index] ?? {};
    const line = wanted[index] ?? '';
    return line === '' ? others : { ...others, [lang]: line };
  });
  while (next.length > 0 && Object.keys(next.at(-1)!).length === 0) next.pop();
  return next;
}
